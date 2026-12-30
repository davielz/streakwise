import { describe, expect, it } from 'vitest';
import type { GoalHistoryEntry, HabitWithMeta } from '../types/habit';
import {
  applyQuickAddValue,
  classifyCheckFeedback,
  formatIndonesianNumber,
  getCompletedDates,
  isHabitCompletedOnDate,
  parseTotalSheetInput,
  resolveCheckInValueAfterGoalChange,
  resolveGoalUpdateAction,
  roundToTwoDecimals,
} from './goals';
import { getContrastIconColor } from '../constants/habitOptions';
import { buildHeatmapGrid } from './heatmap';
import {
  buildCombinedHeatmap,
  calculateDailySummary,
  calculateProgressSummary,
  getAchievedMilestones,
} from './progress';
import { calculateHabitStats } from './stats';
import { getAchievedBadgesForHabit } from './celebrations';

function makeCountHabit(
  overrides: Partial<HabitWithMeta> = {},
): HabitWithMeta {
  const startDate = overrides.startDate ?? '2026-12-21';
  const goalHistory: GoalHistoryEntry[] = overrides.goalHistory ?? [
    {
      id: 'g1',
      habitId: 'h1',
      effectiveFrom: startDate,
      habitType: 'count',
      target: 8,
      unit: 'gelas',
    },
  ];
  const latestGoal = goalHistory[goalHistory.length - 1];
  const checkInValues = overrides.checkInValues ?? {};
  const completedDates = getCompletedDates(goalHistory, checkInValues);
  return {
    id: 'h1',
    name: 'Minum air',
    icon: 'water',
    color: 'blue',
    description: null,
    startDate,
    reminderTime: null,
    checkMode: 'add_one',
    reminderEnabled: false,
    reminderOffsetMin: 0,
    createdAt: `${startDate}T08:00:00`,
    archivedAt: null,
    currentGoal: {
      habitType: latestGoal.habitType,
      target: latestGoal.target,
      unit: latestGoal.unit,
    },
    goalHistory,
    habitTimes: [{ id: 't1', habitId: 'h1', time: '09:00' }],
    currentFrequency: {
      frequencyType: 'daily',
      daysOfWeek: [],
      timesPerWeek: 0,
    },
    frequencyHistory: [
      {
        id: 'f1',
        habitId: 'h1',
        effectiveFrom: startDate,
        frequencyType: 'daily',
        daysOfWeek: [],
        timesPerWeek: 0,
      },
    ],
    checkIns: completedDates,
    checkInValues,
    pauses: [],
    totalRepetitions: completedDates.length,
    ...overrides,
  };
}

describe('goals service: selesai(habit, tanggal) & goal history', () => {
  it('rounds numeric values to 2 decimal places', () => {
    expect(roundToTwoDecimals(1.234)).toBe(1.23);
    expect(roundToTwoDecimals(1.235)).toBe(1.24);
    expect(roundToTwoDecimals(0.1 + 0.2)).toBe(0.3);
    expect(roundToTwoDecimals(-0)).toBe(0);
  });

  it('evaluates selesai(habit, tanggal) using goal_history effective on each date', () => {
    const goalHistory: GoalHistoryEntry[] = [
      {
        id: 'g1',
        habitId: 'h1',
        effectiveFrom: '2026-12-20',
        habitType: 'yes_no',
        target: 1,
        unit: null,
      },
      {
        id: 'g2',
        habitId: 'h1',
        effectiveFrom: '2026-12-23',
        habitType: 'count',
        target: 8,
        unit: 'gelas',
      },
      {
        id: 'g3',
        habitId: 'h1',
        effectiveFrom: '2026-12-26',
        habitType: 'count',
        target: 2.5,
        unit: 'liter',
      },
    ];

    const values: Record<string, number> = {
      '2026-12-21': 1, // yes_no target 1 => selesai
      '2026-12-23': 7, // count target 8 => belum
      '2026-12-24': 8, // count target 8 => selesai
      '2026-12-25': 10, // count target 8 => selesai
      '2026-12-26': 2.49, // count target 2.5 => belum
      '2026-12-27': 2.5, // count target 2.5 => selesai
    };

    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-21')).toBe(true);
    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-22')).toBe(false);
    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-23')).toBe(false);
    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-24')).toBe(true);
    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-25')).toBe(true);
    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-26')).toBe(false);
    expect(isHabitCompletedOnDate(goalHistory, values, '2026-12-27')).toBe(true);
    expect(getCompletedDates(goalHistory, values)).toEqual([
      '2026-12-21',
      '2026-12-24',
      '2026-12-25',
      '2026-12-27',
    ]);
  });

  it('ignores partial count rows in stats, heatmap, progress, mountain summary, ranking, and badges', () => {
    const habit = makeCountHabit({
      startDate: '2026-12-21', // Senin
      checkInValues: {
        '2026-12-21': 8, // selesai
        '2026-12-22': 3, // sebagian (BELUM selesai)
        '2026-12-23': 9, // selesai
        '2026-12-24': 4, // sebagian (BELUM selesai)
      },
    });
    const today = '2026-12-24'; // Kamis

    // Stats (repetisi = hari selesai, bukan jumlah baris atau jumlah nilai)
    const stats = calculateHabitStats({
      startDate: habit.startDate,
      checkIns: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'], // bahkan bila daftar tanggal mentah dikirim
      checkInValues: habit.checkInValues,
      goalHistory: habit.goalHistory,
      frequencyHistory: habit.frequencyHistory,
      pauses: habit.pauses,
      today,
    });
    expect(stats.totalRepetitions).toBe(2);
    expect(stats.currentStreak).toBe(1);
    expect(stats.bestStreak).toBe(1);
    expect(stats.completedScheduled).toBe(2);
    expect(stats.totalScheduled).toBe(3); // 24 belum berakhir

    // Heatmap
    const grid = buildHeatmapGrid({
      rangeStart: '2026-12-21',
      rangeEnd: '2026-12-27',
      habitStartDate: '2026-12-21',
      today,
      checkIns: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'],
      checkInValues: habit.checkInValues,
      goalHistory: habit.goalHistory,
    });
    const byDate = new Map(grid.cells.map((c) => [c.date, c.state]));
    expect(byDate.get('2026-12-21')).toBe('checked');
    expect(byDate.get('2026-12-22')).toBe('empty');
    expect(byDate.get('2026-12-23')).toBe('checked');
    expect(byDate.get('2026-12-24')).toBe('empty');

    // Ringkasan gunung
    expect(calculateDailySummary([habit], '2026-12-22', today).completed).toBe(0);
    expect(calculateDailySummary([habit], '2026-12-23', today).completed).toBe(1);

    // Progres, hari sempurna, bar chart, peringkat
    const summary = calculateProgressSummary([habit], 'week', today);
    expect(summary.completed).toBe(2);
    expect(summary.perfectDays).toBe(2);
    expect(summary.rankings[0].completed).toBe(2);
    expect(summary.barData.find((b) => b.key === '2026-12-22')?.value).toBe(0);
    expect(summary.barData.find((b) => b.key === '2026-12-23')?.value).toBe(1);

    // Heatmap gabungan
    const combined = buildCombinedHeatmap([habit], today);
    const c22 = combined.cells.find((c) => c.date === '2026-12-22');
    const c23 = combined.cells.find((c) => c.date === '2026-12-23');
    expect(c22?.completed).toBe(0);
    expect(c22?.level).toBe(0);
    expect(c23?.completed).toBe(1);
    expect(c23?.level).toBe(4);

    // Badges & milestones
    const badges = getAchievedBadgesForHabit(habit, today);
    expect(badges.map((b) => b.id)).toEqual(['rep_1']);
    const milestones = getAchievedMilestones([habit], today);
    expect(milestones.map((m) => m.badgeId)).toEqual(['rep_1']);
  });

  it('handles times_per_week counting only days reaching count target', () => {
    const habit = makeCountHabit({
      startDate: '2026-12-21', // Senin
      frequencyHistory: [
        {
          id: 'f1',
          habitId: 'h1',
          effectiveFrom: '2026-12-21',
          frequencyType: 'times_per_week',
          daysOfWeek: [],
          timesPerWeek: 2,
        },
      ],
      checkInValues: {
        '2026-12-21': 8, // selesai
        '2026-12-22': 5, // sebagian
        '2026-12-23': 4, // sebagian
        '2026-12-24': 8, // selesai
      },
    });
    const stats = calculateHabitStats({
      startDate: habit.startDate,
      checkIns: [],
      checkInValues: habit.checkInValues,
      goalHistory: habit.goalHistory,
      frequencyHistory: habit.frequencyHistory,
      pauses: [],
      today: '2026-12-27',
    });
    expect(stats.totalRepetitions).toBe(2);
    expect(stats.currentStreak).toBe(2);
    expect(stats.successRate).toBe(100);
  });
});

describe('goal change rules (PRD 6.3)', () => {
  it('ya/tidak -> hitungan: checked becomes new target, unchecked stays 0/null', () => {
    const prev = { habitType: 'yes_no' as const, target: 1, unit: null };
    const next = { habitType: 'count' as const, target: 8, unit: 'gelas' };

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 1,
      }),
    ).toEqual({
      changeKind: 'yes_no_to_count',
      nextValue: 8,
      willLoseTodayValue: false,
    });

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 0,
      }),
    ).toEqual({
      changeKind: 'yes_no_to_count',
      nextValue: null,
      willLoseTodayValue: false,
    });
  });

  it('hitungan -> ya/tidak: met old target becomes 1, partial is deleted with warning', () => {
    const prev = { habitType: 'count' as const, target: 8, unit: 'gelas' };
    const next = { habitType: 'yes_no' as const, target: 1, unit: null };

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 8,
      }),
    ).toEqual({
      changeKind: 'count_to_yes_no',
      nextValue: 1,
      willLoseTodayValue: false,
    });

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 3,
      }),
    ).toEqual({
      changeKind: 'count_to_yes_no',
      nextValue: null,
      willLoseTodayValue: true,
    });
  });

  it('ganti satuan: completed becomes new target, partial is deleted with warning', () => {
    const prev = { habitType: 'count' as const, target: 8, unit: 'gelas' };
    const next = { habitType: 'count' as const, target: 2, unit: 'liter' };

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 9,
      }),
    ).toEqual({
      changeKind: 'unit_change',
      nextValue: 2,
      willLoseTodayValue: false,
    });

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 5,
      }),
    ).toEqual({
      changeKind: 'unit_change',
      nextValue: null,
      willLoseTodayValue: true,
    });
  });

  it('ganti target saja: keeps current value unchanged without losing data', () => {
    const prev = { habitType: 'count' as const, target: 8, unit: 'gelas' };
    const next = { habitType: 'count' as const, target: 10, unit: 'gelas' };

    expect(
      resolveCheckInValueAfterGoalChange({
        prevGoal: prev,
        nextGoal: next,
        currentValue: 8,
      }),
    ).toEqual({
      changeKind: 'target_only',
      nextValue: 8,
      willLoseTodayValue: false,
    });
  });

  it('same-day multiple changes only keep the last entry in goal_history', () => {
    const history: GoalHistoryEntry[] = [
      {
        id: 'g1',
        habitId: 'h1',
        effectiveFrom: '2026-12-20',
        habitType: 'yes_no',
        target: 1,
        unit: null,
      },
    ];

    // Perubahan pertama hari ini -> insert
    expect(
      resolveGoalUpdateAction(
        history,
        { habitType: 'count', target: 8, unit: 'gelas' },
        '2026-12-30',
      ),
    ).toEqual({ type: 'insert', effectiveFrom: '2026-12-30' });

    // Perubahan kedua hari yang sama -> update entri hari ini
    const withToday: GoalHistoryEntry[] = [
      ...history,
      {
        id: 'g2',
        habitId: 'h1',
        effectiveFrom: '2026-12-30',
        habitType: 'count',
        target: 8,
        unit: 'gelas',
      },
    ];
    expect(
      resolveGoalUpdateAction(
        withToday,
        { habitType: 'count', target: 10, unit: 'gelas' },
        '2026-12-30',
      ),
    ).toEqual({ type: 'update', entryId: 'g2', effectiveFrom: '2026-12-30' });

    // Tidak ada perubahan -> none
    expect(
      resolveGoalUpdateAction(
        withToday,
        { habitType: 'count', target: 8, unit: 'gelas' },
        '2026-12-30',
      ),
    ).toEqual({ type: 'none' });
  });

  it('handles TotalInputSheet parsing, quick-add, formatting, feedback, and contrast', () => {
    expect(formatIndonesianNumber(5000)).toBe('5.000');
    expect(formatIndonesianNumber(2.5)).toBe('2,5');

    expect(parseTotalSheetInput('')).toEqual({ ok: true, value: 0 });
    expect(parseTotalSheetInput('2,5')).toEqual({ ok: true, value: 2.5 });
    expect(parseTotalSheetInput('10.25')).toEqual({ ok: true, value: 10.25 });
    expect(parseTotalSheetInput('-1').ok).toBe(false);
    expect(parseTotalSheetInput('1.234').ok).toBe(false);
    expect(parseTotalSheetInput('1000000').ok).toBe(false);

    expect(applyQuickAddValue('3', 5)).toBe('8');
    expect(applyQuickAddValue('999995', 10)).toBe('999999');

    expect(
      classifyCheckFeedback({ habitType: 'count', target: 8, prevValue: 7, nextValue: 8 }),
    ).toBe('celebrate');
    expect(
      classifyCheckFeedback({ habitType: 'count', target: 8, prevValue: 2, nextValue: 3 }),
    ).toBe('partial_up');
    expect(
      classifyCheckFeedback({ habitType: 'count', target: 8, prevValue: 8, nextValue: 9 }),
    ).toBe('over_up');
    expect(
      classifyCheckFeedback({ habitType: 'count', target: 8, prevValue: 3, nextValue: 2 }),
    ).toBe('down');

    expect(getContrastIconColor('#FACC15')).toBe('#17100E');
    expect(getContrastIconColor('#9333EA')).toBe('#FFFFFF');
  });
});
