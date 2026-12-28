import React from 'react';

interface MountainIconProps {
  className?: string;
  size?: number;
}

/**
 * Ikon gunung SVG buatan sendiri untuk menampilkan total repetisi habit (PRD 4.3).
 */
const MountainIcon: React.FC<MountainIconProps> = ({ className, size = 16 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 19L9.8 6.5L13.5 13L16 9.5L21 19H3Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M7.8 10.2L9.8 11.4L11.8 10.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default MountainIcon;
