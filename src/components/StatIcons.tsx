import React from 'react';

export const MountainStatIcon: React.FC<{ className?: string }> = ({
  className = 'sw-stat-icon',
}) => (
  <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
    <g className="sw-stat-peak">
      <path d="M2 42 18 14 27 29 33 20 46 42Z" fill="var(--sw-primary)" />
      <path d="M18 14 12.5 23.5l4-2 3 3 4-2Z" fill="#FFFFFF" />
    </g>
  </svg>
);

export const ProgressRingIcon: React.FC<{
  percent: number;
  className?: string;
}> = ({ percent, className = 'sw-stat-icon' }) => (
  <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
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
      strokeDasharray={`${percent} 100`}
      transform="rotate(-90 24 24)"
    />
  </svg>
);

export const SunPeakIcon: React.FC<{ className?: string }> = ({
  className = 'sw-stat-icon',
}) => (
  <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
    <circle className="sw-peak-sun" cx="24" cy="14" r="9" fill="var(--sw-sun)" />
    <path d="M4 42 18 20 26 32 32 23 44 42Z" fill="var(--sw-primary)" />
    <path d="M18 20 14 26.5l3-1.4 2.2 2 2.8-1.5Z" fill="#FFFFFF" />
  </svg>
);
