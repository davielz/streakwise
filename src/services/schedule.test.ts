import { describe, expect, it } from 'vitest';
import type { FrequencyHistoryEntry, Pause } from '../types/habit';
import { getLast7Days, getWeekdayNumber, msUntilNextLocalMidnight } from '../utils/date';
import {
  getEffectiveFrequencyOnDate,
  isHabitScheduledOnDate,
  isHabitSnoozedOnDate,
  isHabitVisibleOnDate,
  resolveSelectedDateAfterRollover,
} from './schedule';

describe('schedule & local date helpers (pure logic)', () => {
  it('builds 7 local days ending on today without UTC shifts', () => {
    const days = getLast7Days('2026-12-28');
    expect(days).toHaveLength(7);
    expect(days[0].date).toBe('2026-12-22');
    expect(days[0].isToday).toBe(false);
    expect(days[6].date).toBe('2026-12-28');
    expect(days[6].isToday).toBe(true);
    expect(days[6].dayShort).toBe('Sen'); // 28 Des 2026 adalah Senin
  });

  it('maps weekday numbers Monday=1 to Sunday=7', () => {
    expect(getWeekdayNumber('2026-12-28')).toBe(1); // Senin
    expect(getWeekdayNumber('2026-12-27')).toBe(7); // Minggu
    expect(getWeekdayNumber('2026-12-26')).toBe(6); // Sabtu
  });

  it('hides habit before start date', () => {
    expect(isHabitVisibleOnDate({ startDate: '2026-12-25' }, '2026-12-24')).toBe(false);
    expect(isHabitVisibleOnDate({ startDate: '2026-12-25' }, '2026-12-25')).toBe(true);
    expect(isHabitVisibleOnDate({ startDate: '2026-12-25' }, '2026-12-28')).toBe(true);
  });

  it('evaluates scheduled status using frequency history effective dates', () => {
    const history: FrequencyHistoryEntry[] = [
      {
        id: 'f1',
        habitId: 'h1',
        effectiveFrom: '2026-12-01',
        frequencyType: 'specific_days',
        daysOfWeek: [1, 3, 5], // Sen, Rab, Jum
        timesPerWeek: 0,
      },
      {
        id: 'f2',
        habitId: 'h1',
        effectiveFrom: '2026-12-26',
        frequencyType: 'daily',
        daysOfWeek: [],
        timesPerWeek: 0,
      },
    ];

    // 2026-12-22 = Selasa (tidak dijadwalkan)
    expect(isHabitScheduledOnDate(history, '2026-12-22')).toBe(false);
    // 2026-12-23 = Rabu (dijadwalkan)
    expect(isHabitScheduledOnDate(history, '2026-12-23')).toBe(true);
    // 2026-12-27 = Minggu, tapi sudah berubah jadi daily mulai 2026-12-26
    expect(getEffectiveFrequencyOnDate(history, '2026-12-27').frequencyType).toBe('daily');
    expect(isHabitScheduledOnDate(history, '2026-12-27')).toBe(true);
  });

  it('detects snoozed dates', () => {
    const pauses: Pause[] = [
      {
        id: 'p1',
        habitId: 'h1',
        type: 'snooze',
        startDate: '2026-12-25',
        endDate: '2026-12-27',
      },
    ];
    expect(isHabitSnoozedOnDate(pauses, '2026-12-24')).toBe(false);
    expect(isHabitSnoozedOnDate(pauses, '2026-12-26')).toBe(true);
    expect(isHabitSnoozedOnDate(pauses, '2026-12-28')).toBe(false);
  });

  it('updates selectedDate cleanly on day rollover', () => {
    const windowDates = getLast7Days('2026-12-29').map((d) => d.date);
    // Sebelumnya di hari ini -> maju ke hari ini yang baru
    expect(
      resolveSelectedDateAfterRollover('2026-12-28', '2026-12-29', '2026-12-28', windowDates),
    ).toBe('2026-12-29');
    // Sebelumnya di tanggal lampau yang masih dalam 7 hari -> pertahankan
    expect(
      resolveSelectedDateAfterRollover('2026-12-28', '2026-12-29', '2026-12-25', windowDates),
    ).toBe('2026-12-25');
    // Sebelumnya di tanggal paling lama yang sudah keluar dari 7 hari -> kembali ke hari ini baru
    expect(
      resolveSelectedDateAfterRollover('2026-12-28', '2026-12-29', '2026-12-22', windowDates),
    ).toBe('2026-12-29');
  });

  it('calculates positive delay until next local midnight', () => {
    const sample = new Date(2026, 11, 28, 23, 59, 0, 0);
    expect(msUntilNextLocalMidnight(sample)).toBe(60_000);
  });
});
