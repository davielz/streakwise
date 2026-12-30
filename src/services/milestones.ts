import type { HabitStats } from './stats';

export type MilestoneCategory = 'repetitions' | 'streak';

export interface MilestoneDefinition {
  id: string;
  category: MilestoneCategory;
  target: number;
  name: string; // Tetap bahasa Inggris sesuai PRD 8
}

export const REPETITION_MILESTONES: readonly MilestoneDefinition[] = [
  { id: 'rep_1', category: 'repetitions', target: 1, name: 'First Step' },
  { id: 'rep_10', category: 'repetitions', target: 10, name: 'Trailblazer' },
  { id: 'rep_25', category: 'repetitions', target: 25, name: 'Hill Climber' },
  { id: 'rep_50', category: 'repetitions', target: 50, name: 'Ridge Walker' },
  { id: 'rep_100', category: 'repetitions', target: 100, name: 'Mountaineer' },
  { id: 'rep_250', category: 'repetitions', target: 250, name: 'High Peak' },
  { id: 'rep_365', category: 'repetitions', target: 365, name: 'Summit' },
];

export const STREAK_MILESTONES: readonly MilestoneDefinition[] = [
  { id: 'streak_3', category: 'streak', target: 3, name: 'Spark' },
  { id: 'streak_7', category: 'streak', target: 7, name: 'Kindling' },
  { id: 'streak_14', category: 'streak', target: 14, name: 'Flame' },
  { id: 'streak_30', category: 'streak', target: 30, name: 'Blaze' },
  { id: 'streak_100', category: 'streak', target: 100, name: 'Wildfire' },
  { id: 'streak_365', category: 'streak', target: 365, name: 'Eternal Flame' },
];

export const ALL_MILESTONES: readonly MilestoneDefinition[] = [
  ...REPETITION_MILESTONES,
  ...STREAK_MILESTONES,
];

export interface EvaluatedMilestone extends MilestoneDefinition {
  achieved: boolean;
  currentValue: number;
}

export interface MilestoneTrackProgress {
  category: MilestoneCategory;
  currentValue: number;
  badges: EvaluatedMilestone[];
  nextTarget: EvaluatedMilestone | null;
  progressPercent: number; // 0..100
}

export interface HabitMilestonesResult {
  repetitions: MilestoneTrackProgress;
  streak: MilestoneTrackProgress;
  totalAchieved: number;
  totalBadges: number;
}

function evaluateTrack(
  category: MilestoneCategory,
  definitions: readonly MilestoneDefinition[],
  currentValue: number,
): MilestoneTrackProgress {
  const safeValue = Math.max(0, currentValue);
  const badges: EvaluatedMilestone[] = definitions.map((def) => ({
    ...def,
    achieved: safeValue >= def.target,
    currentValue: safeValue,
  }));

  const nextTarget = badges.find((b) => !b.achieved) ?? null;
  const progressPercent = nextTarget
    ? Math.min(100, Math.round((safeValue / nextTarget.target) * 100))
    : 100;

  return {
    category,
    currentValue: safeValue,
    badges,
    nextTarget,
    progressPercent,
  };
}

/**
 * Daftar badge ringkas untuk Overview (PRD 8.2):
 * badge yang sudah diraih (urut naik) ditambah satu target berikutnya.
 */
export function getCompactTrackBadges(
  badges: readonly EvaluatedMilestone[],
): EvaluatedMilestone[] {
  const achieved = badges
    .filter((b) => b.achieved)
    .sort((a, b) => a.target - b.target);
  const nextTarget = badges.find((b) => !b.achieved) ?? null;
  return nextTarget ? [...achieved, nextTarget] : achieved;
}

/**
 * Menghitung status milestone per habit dari statistik riwayat.
 * Badge streak memakai `bestStreak` agar tetap tersimpan walaupun streak saat ini putus,
 * dan otomatis dihitung ulang jika riwayat dikoreksi (uncheck).
 */
export function evaluateHabitMilestones(
  stats: Pick<HabitStats, 'totalRepetitions' | 'bestStreak'>,
): HabitMilestonesResult {
  const repetitions = evaluateTrack(
    'repetitions',
    REPETITION_MILESTONES,
    stats.totalRepetitions,
  );
  const streak = evaluateTrack('streak', STREAK_MILESTONES, stats.bestStreak);

  const totalAchieved =
    repetitions.badges.filter((b) => b.achieved).length +
    streak.badges.filter((b) => b.achieved).length;

  return {
    repetitions,
    streak,
    totalAchieved,
    totalBadges: ALL_MILESTONES.length,
  };
}
