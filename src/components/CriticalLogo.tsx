import React from 'react';

interface CriticalLogoProps {
  size?: number;
  variant?: 'mark' | 'lockup';
  className?: string;
}

/**
 * CRITICAL Brand Emblem:
 * Geometric open 'C' gateway with three East African connectivity nodes
 * converging at a central energy hub. Scales crisply from 20px icons to splash headers.
 */
export const CriticalLogo: React.FC<CriticalLogoProps> = ({
  size = 36,
  variant = 'mark',
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill="currentColor"
          className="text-neutral-900 dark:text-neutral-950"
        />
        <rect
          x="2.75"
          y="2.75"
          width="58.5"
          height="58.5"
          rx="15.25"
          stroke="var(--accent-bg)"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Outer precision C-arc representing African horizon & openness */}
        <path
          d="M44.5 20.5C41.3 16.9 36.8 14.8 31.6 14.8C22.1 14.8 14.5 22.5 14.5 32C14.5 41.5 22.1 49.2 31.6 49.2C36.8 49.2 41.3 47.1 44.5 43.5"
          stroke="var(--accent-bg)"
          strokeWidth="5.75"
          strokeLinecap="round"
        />
        {/* Connectivity rays from central node to East African endpoints */}
        <line
          x1="31.5"
          y1="32"
          x2="46.5"
          y2="20.5"
          stroke="#F4EBDD"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1="31.5"
          y1="32"
          x2="46.5"
          y2="43.5"
          stroke="#F4EBDD"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1="31.5"
          y1="32"
          x2="49.5"
          y2="32"
          stroke="#C9A23A"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Nodes */}
        <circle cx="31.5" cy="32" r="4.8" fill="#F4EBDD" />
        <circle cx="46.5" cy="20.5" r="3.8" fill="#C9A23A" />
        <circle cx="49.5" cy="32" r="3.2" fill="var(--accent-bg)" />
        <circle cx="46.5" cy="43.5" r="3.8" fill="#2876B9" />
      </svg>
      {variant === 'lockup' && (
        <span className="font-display font-bold tracking-tight text-xl leading-none whitespace-nowrap">
          CRITICAL
        </span>
      )}
    </span>
  );
};
