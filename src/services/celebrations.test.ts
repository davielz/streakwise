import { describe, expect, it } from 'vitest';
import type { HabitWithMeta } from '../types/habit';
import { datesToCheckInValues } from './goals';
import {
  buildSilentCelebrationRows,
  findNewCelebrations,
} from './celebrations';

function makeHabit(overrides: Partial<HabitWithMeta> = {}): HabitWithMeta {
  const startDate = overrides.startDate ?? '2026-12-01';
  const checkIns = overrides.checkIns ?? [];
  const checkInValues = overrides.checkInValues ?? datesToCheckInValues(checkIns);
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
      { id: 't1', habitId: overrides.id ?? 'h1', time: '09:00' },
    ],
    currentFrequency: {
      frequencyType: 'daily',
      daysOfWeek: [],
      timesPerWeek: 0,
    },
    frequencyHistory: [
      {
        id: 'f1',
        habitId: overrides.id ?? 'h1',
        effectiveFrom: startDate,
        frequencyType: 'daily',
        daysOfWeek: [],
        timesPerWeek: 0,
      },
    ],
    checkIns,
    checkInValues,
    pauses: [],
    totalRepetitions: checkIns.length,
    ...overrides,
  };
}

describe('celebrations service (PRD 8.3 & 13.1)', () => {
  const today = '2026-12-29';

  it('builds silent backfill rows for all achieved badges during migration without celebrating', () => {
    const active = makeHabit({
      id: 'h1',
      checkIns: ['2026-12-01', '2026-12-02', '2026-12-03'],
    });
    const archived = makeHabit({
      id: 'h2',
      archivedAt: '2026-12-10T08:00:00',
      checkIns: ['2026-12-01'],
    });

    const rows = buildSilentCelebrationRows(
      [active, archived],
      today,
      '2026-12-29T10:00:00',
    );
    expect(rows).toEqual([
      { habit_id: 'h1', badge_key: 'rep_1', celebrated_at: '2026-12-29T10:00:00' },
      { habit_id: 'h1', badge_key: 'streak_3', celebrated_at: '2026-12-29T10:00:00' },
      { habit_id: 'h2', badge_key: 'rep_1', celebrated_at: '2026-12-29T10:00:00' },
    ]);

    const h1Keys = new Set(
      rows.filter((r) => r.habit_id === 'h1').map((r) => r.badge_key),
    );
    expect(
      findNewCelebrations({ habit: active, today, celebratedKeys: h1Keys }),
    ).toEqual([]);
  });

  it('celebrates each badge only once per habit', () => {
    const habit = makeHabit({ checkIns: ['2026-12-01'] });
    const first = findNewCelebrations({
      habit,
      today,
      celebratedKeys: new Set(),
    });
    expect(first.map((i) => i.badgeId)).toEqual(['rep_1']);

    const second = findNewCelebrations({
      habit,
      today,
      celebratedKeys: new Set(['rep_1']),
    });
    expect(second).toEqual([]);
  });

  it('does not re-celebrate after uncheck and re-check', () => {
    const checked = makeHabit({ checkIns: ['2026-12-01'] });
    const celebratedKeys = new Set<string>(['rep_1']);

    const unchecked = makeHabit({ checkIns: [] });
    expect(
      findNewCelebrations({ habit: unchecked, today, celebratedKeys }),
    ).toEqual([]);

    // Re-check: badge_key tetap ada di DB, tidak dirayakan ulang
    expect(
      findNewCelebrations({ habit: checked, today, celebratedKeys }),
    ).toEqual([]);
  });

  it('returns multiple newly achieved badges together', () => {
    const checkIns = [
      '2026-12-01',
      '2026-12-03',
      '2026-12-05',
      '2026-12-07',
      '2026-12-09',
      '2026-12-11',
      '2026-12-13',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
    ];
    const habit = makeHabit({ checkIns });
    const items = findNewCelebrations({
      habit,
      today,
      celebratedKeys: new Set(['rep_1']),
    });
    expect(items.map((i) => i.badgeId)).toEqual(['rep_10', 'streak_3']);
    expect(items.map((i) => i.requirementLabel)).toEqual([
      '10 repetisi',
      '3 hari',
    ]);
  });
});
