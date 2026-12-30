import type { CheckMode, HabitType } from '../types/habit';
import { roundToTwoDecimals } from './goals';

export const DEFAULT_HABIT_TIME = '09:00';
export const DEFAULT_CHECK_MODE: CheckMode = 'add_one';

export interface LegacyHabitLike {
  id: string;
  start_date: string;
  reminder_time?: string | null;
  check_mode?: CheckMode | null;
  reminder_enabled?: number | boolean | null;
  reminder_offset_min?: number | null;
}

export interface LegacyCheckInLike {
  id: string;
  habit_id: string;
  date: string;
  value?: number | null;
}

export interface GoalHistorySeedRow {
  id: string;
  habit_id: string;
  effective_from: string;
  habit_type: HabitType;
  target: number;
  unit: string | null;
}

export interface HabitTimeSeedRow {
  id: string;
  habit_id: string;
  time: string;
}

export interface DefaultHabitV3Fields {
  check_mode: CheckMode;
  reminder_enabled: 0 | 1;
  reminder_offset_min: number;
}

export interface HabitV3DefaultPlan {
  habitFields: DefaultHabitV3Fields;
  goalHistoryRow: GoalHistorySeedRow | null;
  habitTimeRow: HabitTimeSeedRow | null;
}

const VALID_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function normalizeReminderTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return VALID_TIME_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * Mengisi nilai default v1.2.0 (PRD 14.2) untuk satu habit lama.
 * Dapat dipakai ulang oleh migrasi database dan impor JSON lama.
 */
export function buildDefaultV3PlanForHabit(
  habit: LegacyHabitLike,
  options: {
    hasGoalHistory: boolean;
    hasHabitTime: boolean;
    makeId: (prefix: string) => string;
  },
): HabitV3DefaultPlan {
  const validReminder = normalizeReminderTime(habit.reminder_time);

  const checkMode: CheckMode =
    habit.check_mode === 'total' || habit.check_mode === 'add_one'
      ? habit.check_mode
      : DEFAULT_CHECK_MODE;

  const hasExplicitReminderEnabled =
    habit.reminder_enabled !== undefined && habit.reminder_enabled !== null;
  const reminderEnabled: 0 | 1 = hasExplicitReminderEnabled
    ? Number(Boolean(habit.reminder_enabled)) as 0 | 1
    : validReminder
      ? 1
      : 0;

  const reminderOffsetMin =
    typeof habit.reminder_offset_min === 'number' &&
    Number.isFinite(habit.reminder_offset_min)
      ? Math.max(0, Math.round(habit.reminder_offset_min))
      : 0;

  const goalHistoryRow: GoalHistorySeedRow | null = options.hasGoalHistory
    ? null
    : {
        id: options.makeId('goal'),
        habit_id: habit.id,
        effective_from: habit.start_date,
        habit_type: 'yes_no',
        target: 1,
        unit: null,
      };

  const habitTimeRow: HabitTimeSeedRow | null = options.hasHabitTime
    ? null
    : {
        id: options.makeId('time'),
        habit_id: habit.id,
        time: validReminder ?? DEFAULT_HABIT_TIME,
      };

  return {
    habitFields: {
      check_mode: checkMode,
      reminder_enabled: reminderEnabled,
      reminder_offset_min: reminderOffsetMin,
    },
    goalHistoryRow,
    habitTimeRow,
  };
}

/**
 * Mengisi default value pada check-in lama (PRD 14.2: setiap check-in lama bernilai 1).
 */
export function normalizeCheckInValueForV3(
  value: number | null | undefined,
): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return roundToTwoDecimals(value);
  }
  return 1;
}

/**
 * Mengisi semua tabel default v3 dari snapshot tabel cadangan (atau data migrasi).
 * Fungsi murni agar dapat dipakai ulang oleh impor JSON (Tahap 7) dan migrasi DB.
 */
export function fillV3DefaultsForTables<
  THabit extends LegacyHabitLike,
  TCheckIn extends LegacyCheckInLike,
>(
  input: {
    habits: readonly THabit[];
    check_ins: readonly TCheckIn[];
    goal_history?: readonly GoalHistorySeedRow[];
    habit_times?: readonly HabitTimeSeedRow[];
  },
  makeId: (prefix: string) => string,
): {
  habits: (THabit & DefaultHabitV3Fields)[];
  check_ins: (TCheckIn & { value: number })[];
  goal_history: GoalHistorySeedRow[];
  habit_times: HabitTimeSeedRow[];
} {
  const goalHistory = [...(input.goal_history ?? [])];
  const habitTimes = [...(input.habit_times ?? [])];

  const habitIdsWithGoal = new Set(goalHistory.map((g) => g.habit_id));
  const habitIdsWithTime = new Set(habitTimes.map((t) => t.habit_id));

  const habits = input.habits.map((habit) => {
    const plan = buildDefaultV3PlanForHabit(habit, {
      hasGoalHistory: habitIdsWithGoal.has(habit.id),
      hasHabitTime: habitIdsWithTime.has(habit.id),
      makeId,
    });

    if (plan.goalHistoryRow) {
      goalHistory.push(plan.goalHistoryRow);
      habitIdsWithGoal.add(habit.id);
    }
    if (plan.habitTimeRow) {
      habitTimes.push(plan.habitTimeRow);
      habitIdsWithTime.add(habit.id);
    }

    return {
      ...habit,
      ...plan.habitFields,
    };
  });

  const check_ins = input.check_ins.map((row) => ({
    ...row,
    value: normalizeCheckInValueForV3(row.value),
  }));

  return {
    habits,
    check_ins,
    goal_history: goalHistory,
    habit_times: habitTimes,
  };
}
