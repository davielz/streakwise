import { describe, expect, it } from 'vitest';
import type { HabitWithMeta } from '../types/habit';
import { datesToCheckInValues } from './goals';
import {
  buildCombinedHeatmap,
  calculateDailySummary,
  calculateProgressSummary,
  getAchievedMilestones,
  getPeriodBounds,
} from './progress';

function makeHabit(overrides: Partial<HabitWithMeta> = {}): HabitWithMeta {
  const startDate = overrides.startDate ?? '2026-12-21';
  const frequencyHistory = overrides.frequencyHistory ?? [
    {
      id: 'f1',
      habitId: overrides.id ?? 'h1',
      effectiveFrom: startDate,
      frequencyType: 'daily',
      daysOfWeek: [],
      timesPerWeek: 0,
    },
  ];
  const checkIns = overrides.checkIns ?? [];
  const checkInValues = overrides.checkInValues ?? datesToCheckInValues(checkIns);
  const goalHistory = overrides.goalHistory ?? [
    {
      id: 'g1',
      habitId: overrides.id ?? 'h1',
      effectiveFrom: startDate,
      habitType: 'yes_no',
      target: 1,
      unit: null,
    },
  ];
  return {
    id: 'h1',
    name: 'Baca',
    icon: 'book',
    color: 'orange',
    description: null,
    startDate,
    reminderTime: null,
    checkMode: 'add_one',
    reminderEnabled: false,
    reminderOffsetMin: 0,
    createdAt: `${startDate}T08:00:00`,
    archivedAt: null,
    currentGoal: {
      habitType: goalHistory[goalHistory.length - 1].habitType,
      target: goalHistory[goalHistory.length - 1].target,
      unit: goalHistory[goalHistory.length - 1].unit,
    },
    goalHistory,
    habitTimes: [
      { id: 't1', habitId: overrides.id ?? 'h1', time: '09:00' },
    ],
    currentFrequency: {
      frequencyType: frequencyHistory[0].frequencyType,
      daysOfWeek: frequencyHistory[0].daysOfWeek,
      timesPerWeek: frequencyHistory[0].timesPerWeek,
    },
    frequencyHistory,
    checkIns,
    checkInValues,
    pauses: [],
    totalRepetitions: checkIns.length,
    ...overrides,
  };
}

describe('progress service (pure logic)', () => {
  const today = '2026-12-28'; // Senin

  it('computes week/month/year period bounds locally', () => {
    expect(getPeriodBounds('week', '2026-12-30')).toEqual({
      start: '2026-12-28',
      end: '2027-01-03',
      evalEnd: '2026-12-30',
    });
    expect(getPeriodBounds('month', today)).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      evalEnd: '2026-12-28',
    });
    expect(getPeriodBounds('year', today)).toEqual({
      start: '2026-01-01',
      end: '2026-12-31',
      evalEnd: '2026-12-28',
    });
  });

  it('returns empty state cleanly when there are no check-ins', () => {
    const summary = calculateProgressSummary([makeHabit()], 'week', today);
    expect(summary.hasAnyCheckIn).toBe(false);
    expect(summary.completed).toBe(0);
    expect(summary.perfectDays).toBe(0);
    expect(summary.successRate).toBeNull();
    expect(summary.barData).toHaveLength(7);
  });

  it('excludes archived and times_per_week habits from perfect days and combined heatmap', () => {
    const dailyHabit = makeHabit({
      id: 'h1',
      name: 'Minum air',
      startDate: '2026-12-21',
      checkIns: ['2026-12-21', '2026-12-22'],
    });
    const weeklyHabit = makeHabit({
      id: 'h2',
      name: 'Lari',
      startDate: '2026-12-21',
      frequencyHistory: [
        {
          id: 'f2',
          habitId: 'h2',
          effectiveFrom: '2026-12-21',
          frequencyType: 'times_per_week',
          daysOfWeek: [],
          timesPerWeek: 3,
        },
      ],
      checkIns: [],
    });
    const archivedHabit = makeHabit({
      id: 'h3',
      name: 'Lama',
      startDate: '2026-12-21',
      archivedAt: '2026-12-25T10:00:00',
      checkIns: ['2026-12-21', '2026-12-22', '2026-12-23'],
    });

    const summary = calculateProgressSummary(
      [dailyHabit, weeklyHabit, archivedHabit],
      'month',
      '2026-12-23',
    );
    // Hanya dailyHabit yang dihitung -> 2 hari sempurna (21 & 22)
    expect(summary.perfectDays).toBe(2);
    expect(summary.completed).toBe(2); // archivedHabit dikecualikan
    expect(summary.rankings.map((r) => r.habitId)).toEqual(['h1', 'h2']);

    const heatmap = buildCombinedHeatmap(
      [dailyHabit, weeklyHabit, archivedHabit],
      '2026-12-23',
    );
    const dec21 = heatmap.cells.find((c) => c.date === '2026-12-21');
    const dec23 = heatmap.cells.find((c) => c.date === '2026-12-23');
    expect(dec21).toMatchObject({ completed: 1, scheduled: 1, level: 4 });
    expect(dec23).toMatchObject({ completed: 0, scheduled: 1, level: 0 });
  });

  it('orders habit rankings by success rate descending', () => {
    const hA = makeHabit({
      id: 'hA',
      name: 'A',
      startDate: '2026-12-21',
      checkIns: ['2026-12-21'],
    });
    const hB = makeHabit({
      id: 'hB',
      name: 'B',
      startDate: '2026-12-21',
      checkIns: ['2026-12-21', '2026-12-22', '2026-12-23'],
    });
    const summary = calculateProgressSummary([hA, hB], 'month', '2026-12-24');
    expect(summary.rankings[0].habitId).toBe('hB');
    expect(summary.rankings[0].successRate).toBe(100);
    expect(summary.rankings[1].habitId).toBe('hA');
    expect(summary.rankings[1].successRate).toBe(33);
  });

  it('builds 12 monthly bars for year view', () => {
    const h = makeHabit({
      startDate: '2026-01-01',
      checkIns: ['2026-01-05', '2026-01-06', '2026-12-28'],
    });
    const summary = calculateProgressSummary([h], 'year', today);
    expect(summary.barData).toHaveLength(12);
    expect(summary.barData[0]).toMatchObject({ label: 'Jan', value: 2 });
    expect(summary.barData[11]).toMatchObject({ label: 'Des', value: 1 });
  });

  it('collects and sorts achieved milestones by most recent date', () => {
    const h1 = makeHabit({
      id: 'h1',
      name: 'Baca',
      startDate: '2026-12-20',
      checkIns: ['2026-12-20', '2026-12-21', '2026-12-22'],
    });
    const h2 = makeHabit({
      id: 'h2',
      name: 'Air',
      startDate: '2026-12-25',
      checkIns: ['2026-12-25'],
    });
    const achieved = getAchievedMilestones([h1, h2], today);
    expect(achieved.map((a) => `${a.habitId}:${a.badgeName}`)).toEqual([
      'h2:First Step', // 2026-12-25
      'h1:Spark', // 2026-12-22
      'h1:First Step', // 2026-12-20
    ]);
  });
});

describe('calculateDailySummary (PRD 4.3)', () => {
  const today = '2026-12-29'; // Selasa

  it('handles today states: X=0, 0<X<Y, and X=Y', () => {
    const h1 = makeHabit({ id: 'h1', startDate: '2026-12-20', checkIns: [] });
    const h2 = makeHabit({ id: 'h2', startDate: '2026-12-20', checkIns: [] });

    expect(calculateDailySummary([h1, h2], today, today)).toMatchObject({
      completed: 0,
      total: 2,
      ratio: 0,
      isAllDone: false,
      title: '0 dari 2 selesai',
      subtitle: 'Mulai dari satu langkah kecil.',
    });

    const partial = calculateDailySummary(
      [{ ...h1, checkIns: [today], checkInValues: { [today]: 1 } }, h2],
      today,
      today,
    );
    expect(partial).toMatchObject({
      completed: 1,
      total: 2,
      ratio: 0.5,
      isAllDone: false,
      title: '1 dari 2 selesai',
      subtitle: 'Tinggal sedikit lagi.',
    });

    const full = calculateDailySummary(
      [
        { ...h1, checkIns: [today], checkInValues: { [today]: 1 } },
        { ...h2, checkIns: [today], checkInValues: { [today]: 1 } },
      ],
      today,
      today,
    );
    expect(full).toMatchObject({
      completed: 2,
      total: 2,
      ratio: 1,
      isAllDone: true,
      title: '2 dari 2 selesai',
      subtitle: 'Puncak hari ini tercapai.',
    });
  });

  it('uses short readable date as subtitle for past dates', () => {
    const h1 = makeHabit({
      id: 'h1',
      startDate: '2026-12-20',
      checkIns: ['2026-12-28'],
    });
    const res = calculateDailySummary([h1], '2026-12-28', today);
    expect(res).toMatchObject({
      completed: 1,
      total: 1,
      isToday: false,
      isAllDone: true,
      title: '1 dari 1 selesai',
      subtitle: 'Senin, 28 Des',
    });
  });

  it('returns Y=0 with hidden title when no habits are scheduled', () => {
    const futureHabit = makeHabit({
      id: 'h1',
      startDate: '2026-12-29',
    });
    expect(calculateDailySummary([futureHabit], '2026-12-28', today)).toMatchObject({
      completed: 0,
      total: 0,
      ratio: 0,
      isAllDone: false,
      title: null,
      subtitle: 'Tidak ada jadwal · Senin, 28 Des',
    });
    expect(calculateDailySummary([], today, today)).toMatchObject({
      completed: 0,
      total: 0,
      title: null,
      subtitle: 'Tidak ada jadwal hari ini.',
    });
  });

  it('excludes snoozed, archived, and times_per_week habits', () => {
    const daily = makeHabit({
      id: 'h1',
      startDate: '2026-12-20',
      checkIns: [today],
    });
    const snoozed = makeHabit({
      id: 'h2',
      startDate: '2026-12-20',
      pauses: [
        {
          id: 'p1',
          habitId: 'h2',
          type: 'snooze',
          startDate: '2026-12-28',
          endDate: '2026-12-30',
        },
      ],
      checkIns: [today],
    });
    const archived = makeHabit({
      id: 'h3',
      startDate: '2026-12-20',
      archivedAt: '2026-12-29T08:00:00',
      checkIns: [today],
    });
    const weekly = makeHabit({
      id: 'h4',
      startDate: '2026-12-20',
      frequencyHistory: [
        {
          id: 'f4',
          habitId: 'h4',
          effectiveFrom: '2026-12-20',
          frequencyType: 'times_per_week',
          daysOfWeek: [],
          timesPerWeek: 3,
        },
      ],
      checkIns: [],
    });

    expect(
      calculateDailySummary([daily, snoozed, archived, weekly], today, today),
    ).toMatchObject({
      completed: 1,
      total: 1,
      ratio: 1,
      isAllDone: true,
      title: '1 dari 1 selesai',
      subtitle: 'Puncak hari ini tercapai.',
    });
  });
});
