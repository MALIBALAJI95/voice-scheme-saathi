import type { ThemeId } from '../types';

/**
 * Refined architectural civic watermark & subtle dot-grid backdrop.
 * Avoids crude bottom shapes and keeps the canvas composed at both mobile and desktop widths.
 */
export default function BackgroundScene({ theme }: { theme: ThemeId }) {
  if (theme === 'high_contrast') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 800 360"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-[0.06]"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="hc-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.5" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="800" height="360" fill="url(#hc-grid)" />
      </svg>
    );
  }

  const primaryStroke =
    theme === 'harvest'
      ? '#0f5c5c'
      : theme === 'night'
        ? '#f97316'
        : '#d9480f';
  const secondaryStroke =
    theme === 'harvest'
      ? '#15803d'
      : theme === 'night'
        ? '#2dd4bf'
        : '#0f5c5c';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 720"
      className="pointer-events-none fixed inset-0 w-full h-full opacity-[0.14]"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="civic-dots" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill={secondaryStroke} opacity="0.45" />
        </pattern>
      </defs>
      <rect width="1200" height="720" fill="url(#civic-dots)" />

      {/* Subtle Ashoka / civic radial compass motif top-right & bottom-left */}
      <g transform="translate(1060 110)" stroke={primaryStroke} fill="none" opacity="0.35">
        <circle r="130" strokeWidth="1.2" strokeDasharray="6 6" />
        <circle r="92" strokeWidth="1" />
        <circle r="54" strokeWidth="1" strokeDasharray="3 5" />
      </g>

      <g transform="translate(110 610)" stroke={secondaryStroke} fill="none" opacity="0.32">
        <circle r="150" strokeWidth="1.2" />
        <circle r="102" strokeWidth="1" strokeDasharray="5 6" />
      </g>
    </svg>
  );
}
