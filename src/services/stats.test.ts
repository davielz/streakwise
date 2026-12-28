import { describe, expect, it } from 'vitest';
import type { FrequencyHistoryEntry, Pause } from '../types/habit';
import { calculateHabitStats, formatSuccessRate } from './stats';

function makeFreq(
  id: string,
  effectiveFrom: string,
  frequencyType: FrequencyHistoryEntry['frequencyType'],
  daysOfWeek: FrequencyHistoryEntry['daysOfWeek'] = [],
  timesPerWeek = 0,
): FrequencyHistoryEntry {
  return {
    id,
    habitId: 'h1',
    effectiveFrom,
    frequencyType,
    daysOfWeek,
    timesPerWeek,
  };
}

describe('calculateHabitStats (pure logic)', () => {
  it('1. returns null success rate when no schedule is counted yet', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-28',
      today: '2026-12-28',
      checkIns: [],
      frequencyHistory: [makeFreq('f1', '2026-12-28', 'daily')],
      pauses: [],
    });
    expect(res.totalRepetitions).toBe(0);
    expect(res.currentStreak).toBe(0);
    expect(res.bestStreak).toBe(0);
    expect(res.successRate).toBeNull();
    expect(formatSuccessRate(res.successRate)).toBe('–');
  });

  it('2. does not break daily streak when today is not checked yet', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-20',
      today: '2026-12-24',
      checkIns: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'],
      frequencyHistory: [makeFreq('f1', '2026-12-20', 'daily')],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 4,
      currentStreak: 4,
      bestStreak: 4,
      successRate: 100,
    });
  });

  it('3. resets current streak on missed past day and preserves best streak', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-20',
      today: '2026-12-25',
      checkIns: ['2026-12-20', '2026-12-21', '2026-12-23', '2026-12-24'],
      frequencyHistory: [makeFreq('f1', '2026-12-20', 'daily')],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 4,
      currentStreak: 2,
      bestStreak: 2,
      successRate: 80,
    });
  });

  it('4. handles specific_days with off-schedule check-ins', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-21',
      today: '2026-12-28', // Senin, belum check
      checkIns: [
        '2026-12-21', // Sen (jadwal)
        '2026-12-22', // Sel (luar jadwal)
        '2026-12-23', // Rab (jadwal)
        '2026-12-25', // Jum (jadwal)
        '2026-12-27', // Min (luar jadwal)
      ],
      frequencyHistory: [makeFreq('f1', '2026-12-21', 'specific_days', [1, 3, 5])],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 3,
      bestStreak: 3,
      successRate: 100,
    });
  });

  it('5. counts ongoing week checks toward currentStreak without penalizing denominator', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-14',
      today: '2026-12-23',
      checkIns: [
        '2026-12-14',
        '2026-12-16',
        '2026-12-18',
        '2026-12-20', // check ke-4 di minggu 1
        '2026-12-21', // 1 check di minggu berjalan
      ],
      frequencyHistory: [makeFreq('f1', '2026-12-14', 'times_per_week', [], 3)],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 4,
      bestStreak: 4,
      successRate: 100,
    });
  });

  it('6. breaks times_per_week streak when past week missed target and counts ongoing week once target met', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-14',
      today: '2026-12-23',
      checkIns: [
        '2026-12-14',
        '2026-12-16', // M1 hanya 2/3
        '2026-12-21',
        '2026-12-22',
        '2026-12-23', // M2 tercapai 3/3
      ],
      frequencyHistory: [makeFreq('f1', '2026-12-14', 'times_per_week', [], 3)],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 3,
      bestStreak: 3,
      successRate: 83,
    });
  });

  it('7. scales truncated first week target with floor(X * activeDays / 7)', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-17', // Kamis -> Kam, Jum, Sab, Min = 4 hari aktif -> floor(3*4/7)=1
      today: '2026-12-22',
      checkIns: ['2026-12-18'],
      frequencyHistory: [makeFreq('f1', '2026-12-17', 'times_per_week', [], 3)],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 1,
      currentStreak: 1,
      bestStreak: 1,
      successRate: 100,
    });
  });

  it('8. ignores snoozed days for streak and denominator while counting snoozed checks as repetitions', () => {
    const pauses: Pause[] = [
      {
        id: 'p1',
        habitId: 'h1',
        type: 'snooze',
        startDate: '2026-12-22',
        endDate: '2026-12-24',
      },
    ];
    const res = calculateHabitStats({
      startDate: '2026-12-20',
      today: '2026-12-26',
      checkIns: ['2026-12-20', '2026-12-21', '2026-12-23', '2026-12-25', '2026-12-26'],
      frequencyHistory: [makeFreq('f1', '2026-12-20', 'daily')],
      pauses,
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 4,
      bestStreak: 4,
      successRate: 100,
    });
  });

  it('9. preserves streak across archived range', () => {
    const pauses: Pause[] = [
      {
        id: 'p1',
        habitId: 'h1',
        type: 'archive',
        startDate: '2026-12-13',
        endDate: '2026-12-16',
      },
    ];
    const res = calculateHabitStats({
      startDate: '2026-12-10',
      today: '2026-12-18',
      checkIns: ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-17', '2026-12-18'],
      frequencyHistory: [makeFreq('f1', '2026-12-10', 'daily')],
      pauses,
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 5,
      bestStreak: 5,
      successRate: 100,
    });
  });

  it('10. applies frequency history changes from effective date forward', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-21',
      today: '2026-12-28',
      checkIns: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-25', '2026-12-27'],
      frequencyHistory: [
        makeFreq('f1', '2026-12-21', 'daily'),
        makeFreq('f2', '2026-12-25', 'specific_days', [5, 7]),
      ],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 2,
      bestStreak: 3,
      successRate: 83,
    });
  });

  it('11. handles month and year rollover seamlessly for daily', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-29',
      today: '2027-01-03',
      checkIns: ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'],
      frequencyHistory: [makeFreq('f1', '2026-12-29', 'daily')],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 5,
      currentStreak: 5,
      bestStreak: 5,
      successRate: 100,
    });
  });

  it('12. treats cross-year Mon-Sun week as a single week for times_per_week', () => {
    const res = calculateHabitStats({
      startDate: '2026-12-28', // Senin
      today: '2027-01-04', // Senin minggu berikutnya
      checkIns: ['2026-12-30', '2027-01-02'],
      frequencyHistory: [makeFreq('f1', '2026-12-28', 'times_per_week', [], 2)],
      pauses: [],
    });
    expect(res).toMatchObject({
      totalRepetitions: 2,
      currentStreak: 2,
      bestStreak: 2,
      successRate: 100,
    });
  });

  it('13. does not break times_per_week streak when snoozed or archived mid-week', () => {
    const pauses: Pause[] = [
      {
        id: 'p1',
        habitId: 'h1',
        type: 'snooze',
        startDate: '2026-12-23',
        endDate: '2026-12-26', // 4 hari snooze -> sisa 3 hari aktif -> floor(3*3/7)=1
      },
      {
        id: 'p2',
        habitId: 'h1',
        type: 'archive',
        startDate: '2026-12-29',
        endDate: '2027-01-01', // 4 hari arsip di minggu berikutnya -> floor(3*3/7)=1
      },
    ];
    const res = calculateHabitStats({
      startDate: '2026-12-21', // Senin
      today: '2027-01-04', // Senin
      checkIns: ['2026-12-21', '2027-01-02'],
      frequencyHistory: [makeFreq('f1', '2026-12-21', 'times_per_week', [], 3)],
      pauses,
    });
    expect(res).toMatchObject({
      totalRepetitions: 2,
      currentStreak: 2,
      bestStreak: 2,
      successRate: 100,
    });
  });
});
