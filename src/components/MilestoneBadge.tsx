import React, { useState } from 'react';
import { useT } from '../i18n';

export const HEX_PATH = 'M32 2 60 18v36L32 70 4 54V18Z';

interface BadgeArtConfig {
  bg: string;
  renderArt: () => React.ReactNode;
}

const SnowCap: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path d={`M${x} ${y}l-6 10 4-2 3 3 3-3 3 3Z`} fill="#FFFFFF" />
);

const FlameShape: React.FC<{ x: number; y: number; s: number; color: string }> = ({
  x,
  y,
  s,
  color,
}) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    fill={color}
    d="M1-18c2 8 12 11 12 21a13 13 0 0 1-26 0c0-6 3-9 6-11 0 4 2 5 4 6-2-6 0-11 4-16Z"
  />
);

const StarShape: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <path
    fill="#FFF4B0"
    d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`}
  />
);

export const MILESTONE_BADGE_MAP: Record<string, BadgeArtConfig> = {
  rep_1: {
    bg: '#2F9E75',
    renderArt: () => (
      <g fill="#FFFFFF">
        <ellipse cx="25" cy="44" rx="7" ry="11" />
        <circle cx="25" cy="28" r="4" />
        <ellipse cx="41" cy="32" rx="7" ry="11" />
        <circle cx="41" cy="16" r="4" />
      </g>
    ),
  },
  rep_10: {
    bg: '#1D8A99',
    renderArt: () => (
      <>
        <path
          d="M14 60c30-6-4-16 22-26"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeDasharray="6 5"
          fill="none"
        />
        <path
          d="M36 36V12l18 7-18 7"
          fill="#FDE047"
          stroke="#FDE047"
          strokeWidth="3"
        />
      </>
    ),
  },
  rep_25: {
    bg: '#3B82C4',
    renderArt: () => (
      <>
        <path d="M6 54Q24 22 42 54Z" fill="#86C56A" />
        <path d="M24 54Q42 30 58 54Z" fill="#4F9A55" />
        <circle cx="45" cy="21" r="7" fill="#FDE047" />
      </>
    ),
  },
  rep_50: {
    bg: '#5B63C7',
    renderArt: () => (
      <>
        <path d="M4 54 20 26 30 40 42 22 60 54Z" fill="#2E2A5E" />
        <path
          d="M4 54 20 26 30 40 42 22 60 54"
          fill="none"
          stroke="#FDE047"
          strokeWidth="3"
        />
      </>
    ),
  },
  rep_100: {
    bg: '#7C55B8',
    renderArt: () => (
      <>
        <path d="M6 56 32 16 58 56Z" fill="#3D2A63" />
        <SnowCap x={32} y={16} />
      </>
    ),
  },
  rep_250: {
    bg: '#B04F8C',
    renderArt: () => (
      <>
        <path d="M8 56 32 12 56 56Z" fill="#4A2148" />
        <SnowCap x={32} y={12} />
        <path
          d="M8 46h20M36 40h20"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </>
    ),
  },
  rep_365: {
    bg: '#E0661B',
    renderArt: () => (
      <>
        <circle cx="32" cy="34" r="20" fill="#FDE047" />
        <path d="M6 56 32 24 58 56Z" fill="#5A2410" />
        <path
          d="M32 24V8l13 5-13 5"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
      </>
    ),
  },
  streak_3: {
    bg: '#8A4B2A',
    renderArt: () => (
      <>
        <StarShape x={32} y={36} r={20} />
        <StarShape x={48} y={20} r={8} />
        <StarShape x={17} y={52} r={6} />
      </>
    ),
  },
  streak_7: {
    bg: '#9A3F22',
    renderArt: () => (
      <>
        <path
          d="M16 56 48 46M16 46l32 10"
          stroke="#7C4A2D"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <FlameShape x={32} y={36} s={0.85} color="#FBBF24" />
      </>
    ),
  },
  streak_14: {
    bg: '#B53A1C',
    renderArt: () => (
      <>
        <FlameShape x={32} y={40} s={1.4} color="#F97316" />
        <FlameShape x={32} y={46} s={0.7} color="#FDE047" />
      </>
    ),
  },
  streak_30: {
    bg: '#8F1F2E',
    renderArt: () => (
      <>
        <FlameShape x={32} y={40} s={1.6} color="#EF4444" />
        <FlameShape x={32} y={44} s={1.1} color="#F97316" />
        <FlameShape x={32} y={49} s={0.6} color="#FDE047" />
      </>
    ),
  },
  streak_100: {
    bg: '#5C1A3C',
    renderArt: () => (
      <>
        <FlameShape x={18} y={44} s={1} color="#EF4444" />
        <FlameShape x={46} y={44} s={1} color="#EF4444" />
        <FlameShape x={32} y={38} s={1.5} color="#F97316" />
        <FlameShape x={32} y={47} s={0.7} color="#FDE047" />
      </>
    ),
  },
  streak_365: {
    bg: '#1E2A5E',
    renderArt: () => (
      <>
        <FlameShape x={32} y={40} s={1.45} color="#2DD4BF" />
        <FlameShape x={32} y={47} s={0.7} color="#FFFFFF" />
        <ellipse
          cx="32"
          cy="15"
          rx="14"
          ry="4"
          fill="none"
          stroke="#FDE047"
          strokeWidth="3"
        />
      </>
    ),
  },
};

interface MilestoneBadgeProps {
  badgeId: string;
  name: string;
  achieved?: boolean;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  interactive?: boolean;
}

const MilestoneBadge: React.FC<MilestoneBadgeProps> = ({
  badgeId,
  name,
  achieved = true,
  subtitle,
  size = 'md',
  showLabel = true,
  interactive = true,
}) => {
  const tr = useT();
  const [spinKey, setSpinKey] = useState(0);
  const config = MILESTONE_BADGE_MAP[badgeId] ?? MILESTONE_BADGE_MAP.rep_1;

  const svg = (
    <svg
      key={spinKey > 0 ? spinKey : undefined}
      className={`sw-badge-svg${!achieved ? ' is-locked' : ''}${spinKey > 0 ? ' is-spinning' : ''}`}
      viewBox="0 0 64 72"
      aria-hidden="true"
    >
      <path d={HEX_PATH} fill={config.bg} stroke="#F5B400" strokeWidth="3" />
      {config.renderArt()}
    </svg>
  );

  if (!interactive) {
    return (
      <span
        className={`sw-badge sw-badge-${size}${!achieved ? ' is-locked' : ''}`}
        aria-label={
          showLabel
            ? undefined
            : `${name}, ${achieved ? tr.overview.achievedLabel : tr.overview.lockedLabel}`
        }
      >
        {svg}
        {showLabel && <span className="sw-badge-name">{name}</span>}
        {showLabel && subtitle && <span className="sw-badge-sub">{subtitle}</span>}
      </span>
    );
  }

  return (
    <button
      type="button"
      className={`sw-badge sw-badge-btn sw-badge-${size}${!achieved ? ' is-locked' : ''}`}
      aria-label={`${name}, ${subtitle ? subtitle : achieved ? tr.overview.achievedLabel : tr.overview.lockedLabel}`}
      onClick={() => setSpinKey((k) => k + 1)}
    >
      {svg}
      {showLabel && <span className="sw-badge-name">{name}</span>}
      {showLabel && subtitle && <span className="sw-badge-sub">{subtitle}</span>}
    </button>
  );
};

export default MilestoneBadge;
