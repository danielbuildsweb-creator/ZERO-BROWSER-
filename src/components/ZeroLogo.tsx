import React from 'react';

interface ZeroEmblemProps {
  size?: number;
  className?: string;
  variant?: 'default' | 'compact' | 'splash';
}

/**
 * Original ZERO geometric emblem:
 * A precision-chamfered hexagonal-octagonal zero (0) sliced cleanly by an
 * integrated diagonal champagne-gold slash with bevel cutouts.
 */
export const ZeroEmblem: React.FC<ZeroEmblemProps> = ({
  size = 32,
  className = '',
  variant = 'default',
}) => {
  const strokeMain = variant === 'compact' ? 7 : 6;
  const strokeCut = variant === 'compact' ? 11.5 : 10.5;
  const strokeSlash = variant === 'compact' ? 5.2 : 4.8;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer beveled geometric zero ring */}
      <path
        d="M23 11H41L52 22V42L41 53H23L12 42V22L23 11Z"
        stroke="#F5F5F5"
        strokeWidth={strokeMain}
        strokeLinejoin="miter"
      />
      {/* Integrated channel cutout so the slash sits inside the ring geometry */}
      <path
        d="M47 9L17 55"
        stroke="#08090B"
        strokeWidth={strokeCut}
        strokeLinecap="square"
      />
      {/* Champagne-gold diagonal kinetic slash */}
      <path
        d="M46 10.5L18 53.5"
        stroke="url(#zeroSlashGold)"
        strokeWidth={strokeSlash}
        strokeLinecap="square"
      />
      <defs>
        <linearGradient id="zeroSlashGold" x1="18" y1="53.5" x2="46" y2="10.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D6A85C" />
          <stop offset="55%" stopColor="#F0D5A0" />
          <stop offset="100%" stopColor="#D6A85C" />
        </linearGradient>
      </defs>
    </svg>
  );
};

interface ZeroWordmarkProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ZeroWordmark: React.FC<ZeroWordmarkProps> = ({ className = '', size = 'md' }) => {
  const sizeClass =
    size === 'lg'
      ? 'text-3xl sm:text-4xl tracking-[0.26em]'
      : size === 'sm'
      ? 'text-sm tracking-[0.22em]'
      : 'text-lg tracking-[0.24em]';

  return (
    <span
      className={`font-display font-bold uppercase text-[#F5F5F5] select-none whitespace-nowrap ${sizeClass} ${className}`}
    >
      ZERO
    </span>
  );
};

export const ZeroAppIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <div
    style={{ width: size, height: size }}
    className={`inline-flex items-center justify-center rounded-xl bg-[#101216] border border-[#D6A85C]/25 shadow-sm shrink-0 ${className}`}
  >
    <ZeroEmblem size={Math.round(size * 0.68)} variant="compact" />
  </div>
);
