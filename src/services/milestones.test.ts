import { describe, expect, it } from 'vitest';
import {
  REPETITION_MILESTONES,
  STREAK_MILESTONES,
  evaluateHabitMilestones,
  getCompactTrackBadges,
} from './milestones';

describe('evaluateHabitMilestones (pure logic)', () => {
  it('evaluates zero progress with no badges achieved', () => {
    const res = evaluateHabitMilestones({ totalRepetitions: 0, bestStreak: 0 });
    expect(res.totalAchieved).toBe(0);
    expect(res.totalBadges).toBe(13);
    expect(res.repetitions.nextTarget?.name).toBe('First Step');
    expect(res.repetitions.progressPercent).toBe(0);
    expect(res.streak.nextTarget?.name).toBe('Spark');
    expect(res.streak.progressPercent).toBe(0);
  });

  it('verifies every repetition milestone threshold exactly', () => {
    for (let i = 0; i < REPETITION_MILESTONES.length; i += 1) {
      const m = REPETITION_MILESTONES[i];

      const below = evaluateHabitMilestones({
        totalRepetitions: m.target - 1,
        bestStreak: 0,
      });
      expect(below.repetitions.badges[i].achieved).toBe(false);
      expect(below.repetitions.nextTarget?.id).toBe(m.id);

      const at = evaluateHabitMilestones({
        totalRepetitions: m.target,
        bestStreak: 0,
      });
      expect(at.repetitions.badges[i].achieved).toBe(true);
      expect(at.repetitions.badges.filter((b) => b.achieved).length).toBe(i + 1);

      const nextExpected = REPETITION_MILESTONES[i + 1] ?? null;
      expect(at.repetitions.nextTarget?.id ?? null).toBe(nextExpected?.id ?? null);
    }
  });

  it('verifies every streak milestone threshold exactly', () => {
    for (let i = 0; i < STREAK_MILESTONES.length; i += 1) {
      const m = STREAK_MILESTONES[i];

      const below = evaluateHabitMilestones({
        totalRepetitions: 0,
        bestStreak: m.target - 1,
      });
      expect(below.streak.badges[i].achieved).toBe(false);
      expect(below.streak.nextTarget?.id).toBe(m.id);

      const at = evaluateHabitMilestones({
        totalRepetitions: 0,
        bestStreak: m.target,
      });
      expect(at.streak.badges[i].achieved).toBe(true);
      expect(at.streak.badges.filter((b) => b.achieved).length).toBe(i + 1);

      const nextExpected = STREAK_MILESTONES[i + 1] ?? null;
      expect(at.streak.nextTarget?.id ?? null).toBe(nextExpected?.id ?? null);
    }
  });

  it('matches exact PRD English names', () => {
    expect(REPETITION_MILESTONES.map((m) => [m.target, m.name])).toEqual([
      [1, 'First Step'],
      [10, 'Trailblazer'],
      [25, 'Hill Climber'],
      [50, 'Ridge Walker'],
      [100, 'Mountaineer'],
      [250, 'High Peak'],
      [365, 'Summit'],
    ]);
    expect(STREAK_MILESTONES.map((m) => [m.target, m.name])).toEqual([
      [3, 'Spark'],
      [7, 'Kindling'],
      [14, 'Flame'],
      [30, 'Blaze'],
      [100, 'Wildfire'],
      [365, 'Eternal Flame'],
    ]);
  });

  it('computes progress percentage to next target and handles all unlocked', () => {
    const mid = evaluateHabitMilestones({ totalRepetitions: 12, bestStreak: 10 });
    expect(mid.repetitions.nextTarget?.target).toBe(25);
    expect(mid.repetitions.progressPercent).toBe(48);
    expect(mid.streak.nextTarget?.target).toBe(14);
    expect(mid.streak.progressPercent).toBe(71);

    const max = evaluateHabitMilestones({ totalRepetitions: 400, bestStreak: 400 });
    expect(max.totalAchieved).toBe(13);
    expect(max.repetitions.nextTarget).toBeNull();
    expect(max.repetitions.progressPercent).toBe(100);
    expect(max.streak.nextTarget).toBeNull();
    expect(max.streak.progressPercent).toBe(100);
  });

  it('recalculates earned badges when history is corrected (uncheck)', () => {
    const before = evaluateHabitMilestones({ totalRepetitions: 10, bestStreak: 7 });
    expect(before.repetitions.badges[1].achieved).toBe(true); // Trailblazer
    expect(before.streak.badges[1].achieved).toBe(true); // Kindling

    const after = evaluateHabitMilestones({ totalRepetitions: 9, bestStreak: 6 });
    expect(after.repetitions.badges[1].achieved).toBe(false);
    expect(after.streak.badges[1].achieved).toBe(false);
  });

  it('builds compact Overview badge list for none, partial, and all achieved', () => {
    const none = evaluateHabitMilestones({ totalRepetitions: 0, bestStreak: 0 });
    expect(getCompactTrackBadges(none.repetitions.badges).map((b) => b.name)).toEqual([
      'First Step',
    ]);
    expect(getCompactTrackBadges(none.streak.badges).map((b) => b.name)).toEqual([
      'Spark',
    ]);

    const partial = evaluateHabitMilestones({ totalRepetitions: 14, bestStreak: 5 });
    expect(getCompactTrackBadges(partial.repetitions.badges).map((b) => b.name)).toEqual([
      'First Step',
      'Trailblazer',
      'Hill Climber',
    ]);
    expect(getCompactTrackBadges(partial.streak.badges).map((b) => b.name)).toEqual([
      'Spark',
      'Kindling',
    ]);

    const all = evaluateHabitMilestones({ totalRepetitions: 400, bestStreak: 400 });
    expect(getCompactTrackBadges(all.repetitions.badges)).toHaveLength(7);
    expect(getCompactTrackBadges(all.streak.badges)).toHaveLength(6);
  });
});
