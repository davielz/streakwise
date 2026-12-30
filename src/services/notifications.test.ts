import { describe, expect, it } from 'vitest';
import { Weekday } from '@capacitor/local-notifications';
import type { HabitWithMeta } from '../types/habit';
import {
  buildHabitNotificationPlans,
  computeReminderScheduleTime,
  formatNotificationBody,
  mapToCapacitorWeekday,
  parseReminderTime,
  shiftWeekday,
  stableNotificationId,
} from './notifications';

function makeHabit(overrides: Partial<HabitWithMeta> = {}): HabitWithMeta {
  const startDate = overrides.startDate ?? '2026-12-20';
  const id = overrides.id ?? 'h1';
  return {
    id,
    name: 'Baca buku',
    icon: 'book',
    color: 'orange',
    description: null,
    startDate,
    reminderTime: null,
    checkMode: 'add_one',
    reminderEnabled: true,
    reminderOffsetMin: 0,
    createdAt: `${startDate}T08:00:00`,
    archivedAt: null,
    currentGoal: { habitType: 'yes_no', target: 1, unit: null },
    goalHistory: [
      {
        id: 'g1',
        habitId: id,
        effectiveFrom: startDate,
        habitType: 'yes_no',
        target: 1,
        unit: null,
      },
    ],
    habitTimes: [{ id: 't1', habitId: id, time: '08:30' }],
    currentFrequency: {
      frequencyType: 'daily',
      daysOfWeek: [],
      timesPerWeek: 0,
    },
    frequencyHistory: [],
    checkIns: [],
    checkInValues: {},
    pauses: [],
    totalRepetitions: 0,
    ...overrides,
  };
}

describe('notifications service (PRD 6.6)', () => {
  it('maps Monday=1..Sunday=7 to Capacitor Weekday enum', () => {
    expect(mapToCapacitorWeekday(1)).toBe(Weekday.Monday);
    expect(mapToCapacitorWeekday(5)).toBe(Weekday.Friday);
    expect(mapToCapacitorWeekday(7)).toBe(Weekday.Sunday);
  });

  it('shifts weekday backward across Monday->Sunday boundary', () => {
    expect(shiftWeekday(1, -1)).toBe(7); // Senin - 1 = Minggu
    expect(shiftWeekday(3, -1)).toBe(2); // Rabu - 1 = Selasa
    expect(shiftWeekday(7, -1)).toBe(6); // Minggu - 1 = Sabtu
    expect(shiftWeekday(1, 0)).toBe(1);
  });

  it('produces stable positive 32-bit notification IDs', () => {
    const a = stableNotificationId('h1:time:09:00:daily');
    const b = stableNotificationId('h1:time:09:00:daily');
    const c = stableNotificationId('h2:time:09:00:daily');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThanOrEqual(0x7fffffff);
  });

  it('validates HH:mm reminder times and formats notification copy', () => {
    expect(parseReminderTime('08:30')).toEqual({ hour: 8, minute: 30 });
    expect(parseReminderTime('23:59')).toEqual({ hour: 23, minute: 59 });
    expect(parseReminderTime('25:00')).toBeNull();
    expect(parseReminderTime('')).toBeNull();
    expect(parseReminderTime(null)).toBeNull();

    expect(formatNotificationBody('09:00', 0)).toBe('Saatnya pukul 09.00');
    expect(formatNotificationBody('09:00', 5)).toBe('5 menit lagi, pukul 09.00');
    expect(formatNotificationBody('09:00', 30)).toBe('30 menit lagi, pukul 09.00');
    expect(formatNotificationBody('09:00', 60)).toBe('1 jam lagi, pukul 09.00');
  });

  it('shifts midnight wraparound reminder to previous day (00:02 - 5m = 23:57)', () => {
    expect(computeReminderScheduleTime('00:02', 5)).toEqual({
      hour: 23,
      minute: 57,
      dayOffset: -1,
    });
    expect(computeReminderScheduleTime('00:30', 60)).toEqual({
      hour: 23,
      minute: 30,
      dayOffset: -1,
    });
    expect(computeReminderScheduleTime('09:00', 15)).toEqual({
      hour: 8,
      minute: 45,
      dayOffset: 0,
    });

    const specificMidnight = makeHabit({
      id: 'm1',
      habitTimes: [{ id: 'tm1', habitId: 'm1', time: '00:02' }],
      reminderEnabled: true,
      reminderOffsetMin: 5,
      currentFrequency: {
        frequencyType: 'specific_days',
        daysOfWeek: [1, 3], // Senin & Rabu -> harus bergeser ke Minggu & Selasa
        timesPerWeek: 0,
      },
    });

    const plans = buildHabitNotificationPlans([specificMidnight], {
      notificationsEnabled: true,
      today: '2026-12-28',
    });
    expect(plans).toHaveLength(2);
    expect(plans.map((p) => ({ weekday: p.weekday, hour: p.hour, minute: p.minute, body: p.body }))).toEqual([
      {
        weekday: Weekday.Sunday,
        hour: 23,
        minute: 57,
        body: '5 menit lagi, pukul 00.02',
      },
      {
        weekday: Weekday.Tuesday,
        hour: 23,
        minute: 57,
        body: '5 menit lagi, pukul 00.02',
      },
    ]);
  });

  it('returns empty list when global toggle is off, habit archived, or reminder disabled', () => {
    const habits = [
      makeHabit({ id: 'h1' }),
      makeHabit({ id: 'h2', archivedAt: '2026-12-25T10:00:00' }),
      makeHabit({ id: 'h3', reminderEnabled: false }),
    ];
    expect(
      buildHabitNotificationPlans(habits, {
        notificationsEnabled: false,
        today: '2026-12-28',
      }),
    ).toEqual([]);

    const enabled = buildHabitNotificationPlans(habits, {
      notificationsEnabled: true,
      today: '2026-12-28',
    });
    expect(enabled).toHaveLength(1);
    expect(enabled[0].kind).toBe('daily');
    expect(enabled[0].body).toBe('Saatnya pukul 08.30');
  });

  it('uses one daily schedule per time for daily & times_per_week, and weekday schedules for specific_days', () => {
    const dailyMulti = makeHabit({
      id: 'd1',
      habitTimes: [
        { id: 't1', habitId: 'd1', time: '07:00' },
        { id: 't2', habitId: 'd1', time: '19:30' },
      ],
      reminderOffsetMin: 10,
      currentFrequency: {
        frequencyType: 'daily',
        daysOfWeek: [],
        timesPerWeek: 0,
      },
    });
    const weekly = makeHabit({
      id: 'w1',
      habitTimes: [{ id: 'tw1', habitId: 'w1', time: '09:00' }],
      currentFrequency: {
        frequencyType: 'times_per_week',
        daysOfWeek: [],
        timesPerWeek: 3,
      },
    });
    const specific = makeHabit({
      id: 's1',
      habitTimes: [
        { id: 'ts1', habitId: 's1', time: '08:00' },
        { id: 'ts2', habitId: 's1', time: '20:00' },
      ],
      currentFrequency: {
        frequencyType: 'specific_days',
        daysOfWeek: [1, 3, 7], // Sen, Rab, Min
        timesPerWeek: 0,
      },
    });

    const plans = buildHabitNotificationPlans([dailyMulti, weekly, specific], {
      notificationsEnabled: true,
      today: '2026-12-28',
    });
    // 2 (daily multi) + 1 (times_per_week) + 2*3 (specific_days) = 9
    expect(plans).toHaveLength(9);
    expect(plans[0]).toMatchObject({ kind: 'daily', hour: 6, minute: 50, body: '10 menit lagi, pukul 07.00' });
    expect(plans[1]).toMatchObject({ kind: 'daily', hour: 19, minute: 20, body: '10 menit lagi, pukul 19.30' });
    expect(plans[2]).toMatchObject({ kind: 'daily', hour: 9, minute: 0 });
    expect(new Set(plans.map((p) => p.id)).size).toBe(9);
  });

  it('replaces repeating reminders for all times with one-shot reminders after snooze ends (including midnight wrap)', () => {
    const snoozed = makeHabit({
      id: 'sn1',
      habitTimes: [
        { id: 't1', habitId: 'sn1', time: '00:02' },
        { id: 't2', habitId: 'sn1', time: '09:00' },
      ],
      reminderOffsetMin: 5,
      pauses: [
        {
          id: 'p1',
          habitId: 'sn1',
          type: 'snooze',
          startDate: '2026-12-28',
          endDate: '2026-12-30',
        },
      ],
    });
    const plans = buildHabitNotificationPlans([snoozed], {
      notificationsEnabled: true,
      today: '2026-12-28',
      now: new Date(2026, 11, 28, 10, 0, 0),
    });
    expect(plans).toHaveLength(2);
    expect(plans[0].kind).toBe('once_after_snooze');
    // 2026-12-31 00:02 - 5m = 2026-12-30 23:57
    expect(plans[0].at?.getFullYear()).toBe(2026);
    expect(plans[0].at?.getMonth()).toBe(11);
    expect(plans[0].at?.getDate()).toBe(30);
    expect(plans[0].at?.getHours()).toBe(23);
    expect(plans[0].at?.getMinutes()).toBe(57);
    // 2026-12-31 09:00 - 5m = 2026-12-31 08:55
    expect(plans[1].at?.getDate()).toBe(31);
    expect(plans[1].at?.getHours()).toBe(8);
    expect(plans[1].at?.getMinutes()).toBe(55);
  });
});
