import { t, type Lang } from '../i18n';
import type { HabitWithMeta } from '../types/habit';
import {
  evaluateHabitMilestones,
  type EvaluatedMilestone,
  type MilestoneCategory,
} from './milestones';
import { calculateHabitStats } from './stats';

export interface BadgeCelebrationRow {
  habit_id: string;
  badge_key: string;
  celebrated_at: string;
}

export interface CelebrationItem {
  habitId: string;
  habitName: string;
  badgeId: string;
  badgeName: string;
  category: MilestoneCategory;
  target: number;
  requirementLabel: string;
}

export function formatBadgeRequirement(
  category: MilestoneCategory,
  target: number,
  lang: Lang = 'id',
): string {
  const units = t(lang).units;
  return category === 'streak' ? units.days(target) : units.repetitions(target);
}

/**
 * Mengambil seluruh badge yang saat ini berstatus diraih oleh suatu habit.
 */
export function getAchievedBadgesForHabit(
  habit: HabitWithMeta,
  today: string,
): EvaluatedMilestone[] {
  const stats = calculateHabitStats({
    startDate: habit.startDate,
    checkIns: habit.checkIns,
    checkInValues: habit.checkInValues,
    goalHistory: habit.goalHistory,
    frequencyHistory: habit.frequencyHistory,
    pauses: habit.pauses,
    today,
  });
  const evaluation = evaluateHabitMilestones(stats);
  return [...evaluation.repetitions.badges, ...evaluation.streak.badges].filter(
    (b) => b.achieved,
  );
}

/**
 * Menentukan badge baru yang belum pernah dirayakan untuk suatu habit (PRD 8.3).
 * Uncheck lalu check tidak akan memicu ulang selama `badge_key` sudah ada di `celebratedKeys`.
 */
export function findNewCelebrations(params: {
  habit: HabitWithMeta;
  today: string;
  celebratedKeys: ReadonlySet<string>;
}): CelebrationItem[] {
  const achieved = getAchievedBadgesForHabit(params.habit, params.today);
  return achieved
    .filter((badge) => !params.celebratedKeys.has(badge.id))
    .map((badge) => ({
      habitId: params.habit.id,
      habitName: params.habit.name,
      badgeId: badge.id,
      badgeName: badge.name,
      category: badge.category,
      target: badge.target,
      requirementLabel: formatBadgeRequirement(badge.category, badge.target),
    }));
}

/**
 * Membangun daftar catatan perayaan untuk diisi diam-diam saat migrasi, impor,
 * atau perubahan frekuensi/tanggal mulai/tunda (PRD 8.3 & 13.1).
 */
export function buildSilentCelebrationRows(
  habits: readonly HabitWithMeta[],
  today: string,
  timestamp: string,
): BadgeCelebrationRow[] {
  const rows: BadgeCelebrationRow[] = [];
  for (const habit of habits) {
    const achieved = getAchievedBadgesForHabit(habit, today);
    for (const badge of achieved) {
      rows.push({
        habit_id: habit.id,
        badge_key: badge.id,
        celebrated_at: timestamp,
      });
    }
  }
  return rows;
}
