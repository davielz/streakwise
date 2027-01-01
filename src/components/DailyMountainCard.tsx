import React, { useId } from 'react';
import { useT } from '../i18n';
import type { DailySummary } from '../services/progress';

interface DailyMountainCardProps {
  summary: DailySummary;
  holdSunRise?: boolean;
}

const MOUNTAIN_PATH = 'M0 110 L80 45 L120 70 L210 12 L320 110 Z';

const DailyMountainCard: React.FC<DailyMountainCardProps> = ({
  summary,
  holdSunRise = false,
}) => {
  const tr = useT();
  const clipId = useId();
  const translateY = (1 - summary.ratio) * 110;
  const showSun = summary.isAllDone && !holdSunRise;

  return (
    <section
      className={`sw-hero-card${showSun ? ' is-done' : ''}`}
      aria-label={tr.dailyMountain.ariaLabel}
    >
      <div className="sw-hero-header">
        {summary.title && (
          <p className="sw-hero-count" aria-live="polite">
            {summary.title}
          </p>
        )}
        <p className="sw-hero-msg">{summary.subtitle}</p>
      </div>

      <svg
        className="sw-hero-svg"
        viewBox="0 0 320 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={MOUNTAIN_PATH} />
          </clipPath>
        </defs>
        <circle className="sw-hero-sun" cx="262" cy="30" r="16" />
        <path d={MOUNTAIN_PATH} fill="var(--sw-heatmap-empty)" />
        {summary.total > 0 && (
          <g clipPath={`url(#${clipId})`}>
            <rect
              className="sw-hero-fill"
              width="320"
              height="110"
              style={{ transform: `translateY(${translateY}px)` }}
            />
          </g>
        )}
      </svg>
    </section>
  );
};

export default DailyMountainCard;
