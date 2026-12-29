import React, { useEffect, useState } from 'react';
import { useAnimatedNumber, useReducedMotion } from '../services/motion';
import { formatSuccessRate, type HabitStats } from '../services/stats';

interface HabitOverviewStatsProps {
  stats: HabitStats;
  isSnoozed: boolean;
  isScheduledToday: boolean;
  playKey: number;
}

const STAT_ANIM_MS = 700;

const HabitOverviewStats: React.FC<HabitOverviewStatsProps> = ({
  stats,
  isSnoozed,
  isScheduledToday,
  playKey,
}) => {
  const reducedMotion = useReducedMotion();
  const [ringReady, setRingReady] = useState(reducedMotion);

  const animatedReps = useAnimatedNumber(stats.totalRepetitions, STAT_ANIM_MS, 0);
  const animatedRate = useAnimatedNumber(
    stats.successRate ?? 0,
    STAT_ANIM_MS,
    0,
  );
  const animatedCurrentStreak = useAnimatedNumber(
    stats.currentStreak,
    STAT_ANIM_MS,
    0,
  );
  const animatedBestStreak = useAnimatedNumber(stats.bestStreak, STAT_ANIM_MS, 0);

  useEffect(() => {
    if (reducedMotion) {
      setRingReady(true);
      return;
    }
    setRingReady(false);
    const rafId = window.requestAnimationFrame(() => {
      setRingReady(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [playKey, reducedMotion]);

  const hasRate = stats.successRate !== null;
  const ringPercent = hasRate && ringReady ? (stats.successRate ?? 0) : 0;
  const isStreakLit = stats.currentStreak > 0;

  let zeroStreakHint: string | null = null;
  if (!isStreakLit) {
    if (isSnoozed) {
      zeroStreakHint = 'Sedang ditunda';
    } else if (!isScheduledToday) {
      zeroStreakHint = 'Mulai streak baru di jadwal berikutnya';
    } else {
      zeroStreakHint = 'Mulai streak baru hari ini';
    }
  }

  return (
    <div className="sw-stats-grid" key={playKey}>
      {/* Total repetisi */}
      <div className="sw-stat-box sw-stat-box-rich">
        <svg className="sw-stat-icon" viewBox="0 0 48 48" aria-hidden="true">
          <g className="sw-stat-peak">
            <path d="M2 42 18 14 27 29 33 20 46 42Z" fill="var(--sw-primary)" />
            <path d="M18 14 12.5 23.5l4-2 3 3 4-2Z" fill="#FFFFFF" />
          </g>
        </svg>
        <span className="sw-stat-value sw-stat-value-lg">{animatedReps}</span>
        <span className="sw-stat-label">Total repetisi</span>
      </div>

      {/* Tingkat keberhasilan */}
      <div className="sw-stat-box sw-stat-box-rich">
        <svg className="sw-stat-icon" viewBox="0 0 48 48" aria-hidden="true">
          <circle
            cx="24"
            cy="24"
            r="19"
            fill="none"
            stroke="var(--sw-heatmap-empty)"
            strokeWidth="7"
          />
          <circle
            className="sw-stat-ring"
            cx="24"
            cy="24"
            r="19"
            fill="none"
            stroke="var(--sw-accent)"
            strokeWidth="7"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${ringPercent} 100`}
            transform="rotate(-90 24 24)"
          />
        </svg>
        <span className="sw-stat-value sw-stat-value-lg">
          {hasRate ? formatSuccessRate(animatedRate) : '–'}
        </span>
        <span className="sw-stat-label">Tingkat keberhasilan</span>
      </div>

      {/* Streak saat ini */}
      <div className={`sw-stat-box sw-stat-box-rich${isStreakLit ? ' is-lit' : ''}`}>
        <svg className="sw-stat-icon" viewBox="0 0 48 48" aria-hidden="true">
          <path
            className="sw-stat-flame"
            d="M25 3c2 10 15 14 15 27a16 15 0 0 1-32 0c0-7 4-11 7-14 0 5 2 7 5 8-2-8 0-15 5-21Z"
          />
        </svg>
        <span className="sw-stat-value sw-stat-value-lg sw-stat-highlight">
          {animatedCurrentStreak}
        </span>
        <span className="sw-stat-label">
          {zeroStreakHint ?? 'Streak saat ini'}
        </span>
      </div>

      {/* Streak tertinggi */}
      <div className="sw-stat-box sw-stat-box-rich">
        <svg className="sw-stat-icon" viewBox="0 0 48 48" aria-hidden="true">
          <g className="sw-stat-cup" fill="var(--sw-highlight)">
            <path d="M13 6h22v12a11 11 0 0 1-22 0Z" />
            <path d="M21 28h6v8h7v6H14v-6h7Z" />
            <path
              d="M13 10H6c0 8 3 11 9 12M35 10h7c0 8-3 11-9 12"
              fill="none"
              stroke="var(--sw-highlight)"
              strokeWidth="3"
            />
          </g>
        </svg>
        <span className="sw-stat-value sw-stat-value-lg sw-stat-highlight">
          {animatedBestStreak}
        </span>
        <span className="sw-stat-label">Streak tertinggi</span>
      </div>
    </div>
  );
};

export default HabitOverviewStats;
