import { describe, expect, it } from 'vitest';
import { Weekday } from '@capacitor/local-notifications';
import type { HabitWithMeta } from '../types/habit';
import {
  buildHabitNotificationPlans,
  mapToCapacitorWeekday,
  parseReminderTime,
  stableNotificationId,
} from './notifications';

function makeHabit(overrides: Partial<HabitWithMeta> = {}): HabitWithMeta {
  const startDate = overrides.startDate ?? '2026-12-20';
  return {
    id: 'h1',
    name: 'Baca buku',
    icon: 'book',
    color: 'orange',
    description: null,
    startDate,
    reminderTime: '08:30',
    checkMode: 'add_one',
    reminderEnabled: true,
    reminderOffsetMin: 0,
    createdAt: `${startDate}T08:00:00`,
    archivedAt: null,
    currentGoal: { habitType: 'yes_no', target: 1, unit: null },
    goalHistory: [
      {
        id: 'g1',
        habitId: overrides.id ?? 'h1',
        effectiveFrom: startDate,
        habitType: 'yes_no',
        target: 1,
        unit: null,
      },
    ],
    habitTimes: [
      { id: 't1', habitId: overrides.id ?? 'h1', time: '08:30' },
    ],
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

describe('notifications service (pure logic)', () => {
  it('maps Monday=1..Sunday=7 to Capacitor Weekday enum', () => {
    expect(mapToCapacitorWeekday(1)).toBe(Weekday.Monday);
    expect(mapToCapacitorWeekday(5)).toBe(Weekday.Friday);
    expect(mapToCapacitorWeekday(7)).toBe(Weekday.Sunday);
  });

  it('produces stable positive 32-bit notification IDs', () => {
    const a = stableNotificationId('h1:daily');
    const b = stableNotificationId('h1:daily');
    const c = stableNotificationId('h2:daily');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThanOrEqual(0x7fffffff);
  });

  it('validates HH:mm reminder times', () => {
    expect(parseReminderTime('08:30')).toEqual({ hour: 8, minute: 30 });
    expect(parseReminderTime('23:59')).toEqual({ hour: 23, minute: 59 });
    expect(parseReminderTime('25:00')).toBeNull();
    expect(parseReminderTime('')).toBeNull();
    expect(parseReminderTime(null)).toBeNull();
  });

  it('returns empty list when disabled or habit is archived / has no reminder', () => {
    const habits = [
      makeHabit({ id: 'h1' }),
      makeHabit({ id: 'h2', archivedAt: '2026-12-25T10:00:00' }),
      makeHabit({ id: 'h3', reminderTime: null }),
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
  });

  it('schedules daily reminders for times_per_week and weekday reminders for specific_days', () => {
    const weekly = makeHabit({
      id: 'w1',
      currentFrequency: {
        frequencyType: 'times_per_week',
        daysOfWeek: [],
        timesPerWeek: 3,
      },
    });
    const specific = makeHabit({
      id: 's1',
      reminderTime: '19:15',
      currentFrequency: {
        frequencyType: 'specific_days',
        daysOfWeek: [1, 3, 7], // Sen, Rab, Min
        timesPerWeek: 0,
      },
    });

    const plans = buildHabitNotificationPlans([weekly, specific], {
      notificationsEnabled: true,
      today: '2026-12-28',
    });
    expect(plans).toHaveLength(4);
    expect(plans[0].kind).toBe('daily');
    expect(plans.slice(1).map((p) => p.weekday)).toEqual([
      Weekday.Monday,
      Weekday.Wednesday,
      Weekday.Sunday,
    ]);
  });

  it('replaces repeating reminder with one-shot reminder after snooze ends', () => {
    const snoozed = makeHabit({
      id: 'sn1',
      reminderTime: '09:00',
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
    expect(plans).toHaveLength(1);
    expect(plans[0].kind).toBe('once_after_snooze');
    expect(plans[0].at?.getFullYear()).toBe(2026);
    expect(plans[0].at?.getMonth()).toBe(11);
    expect(plans[0].at?.getDate()).toBe(31);
    expect(plans[0].at?.getHours()).toBe(9);
    expect(plans[0].at?.getMinutes()).toBe(0);
  });
});
