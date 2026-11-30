import React, { useId } from 'react';
import { cn } from '../lib/utils.ts';

interface AnbuLogoProps {
  variant?: 'icon' | 'header' | 'splash';
  className?: string;
  showTagline?: boolean;
}

/**
 * 100% Vector SVG + CSS ANBU Brand Identity
 * - Two abstract human profiles facing each other inside a luminous heart
 * - Small pink heart floating above the profiles
 * - Electric blue (#27B8FF), vibrant pink (#FF2D8D), deep purple (#240047 -> #8500B9), crisp white (#FFFFFF)
 * - Bold ANBU vector typography with heart cutout inside the letter 'A'
 */
export const AnbuMarkSvg: React.FC<{
  size?: number;
  roundedSquare?: boolean;
  className?: string;
}> = ({ size = 64, roundedSquare = true, className }) => {
  const uid = useId().replace(/:/g, '');
  const bgGrad = `anbu-bg-${uid}`;
  const heartGrad = `anbu-heart-${uid}`;
  const glowGrad = `anbu-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ANBU Heart Emblem"
    >
      <defs>
        <linearGradient id={bgGrad} x1="48" y1="32" x2="464" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#240047" />
          <stop offset="52%" stopColor="#8500B9" />
          <stop offset="100%" stopColor="#FF2D8D" />
        </linearGradient>
        <linearGradient id={heartGrad} x1="110" y1="110" x2="405" y2="410" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#27B8FF" />
          <stop offset="52%" stopColor="#8500B9" />
          <stop offset="100%" stopColor="#FF2D8D" />
        </linearGradient>
        <radialGradient id={glowGrad} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 130) rotate(45) scale(360)">
          <stop offset="0%" stopColor="#27B8FF" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#8500B9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {roundedSquare && (
        <>
          <rect width="512" height="512" rx="116" fill={`url(#${bgGrad})`} />
          <rect width="512" height="512" rx="116" fill={`url(#${glowGrad})`} />
          <rect
            x="10"
            y="10"
            width="492"
            height="492"
            rx="108"
            stroke="#FFFFFF"
            strokeOpacity="0.18"
            strokeWidth="4"
          />
        </>
      )}

      {/* Outer luminous heart silhouette */}
      <path
        d="M256 424C256 424 88 320 88 202C88 142 134 100 190 100C224 100 245 118 256 140C267 118 288 100 322 100C378 100 424 142 424 202C424 320 256 424 256 424Z"
        fill={roundedSquare ? '#FFFFFF' : `url(#${heartGrad})`}
        fillOpacity={roundedSquare ? '0.96' : '1'}
      />

      {/* Inner gradient heart field creating contrast for the white facing profiles */}
      <path
        d="M256 402C256 402 108 308 108 204C108 154 146 118 192 118C222 118 242 134 256 156C270 134 290 118 320 118C366 118 404 154 404 204C404 308 256 402 256 402Z"
        fill={`url(#${heartGrad})`}
      />

      {/* Left abstract human profile facing right */}
      <g fill="#FFFFFF">
        <circle cx="192" cy="212" r="28" />
        <path d="M138 300C144 264 169 246 198 246C221 246 239 262 246 286C249 298 244 334 234 366C187 346 156 322 138 300Z" />
      </g>

      {/* Right abstract human profile facing left */}
      <g fill="#FFFFFF" fillOpacity="0.94">
        <circle cx="320" cy="212" r="28" />
        <path d="M374 300C368 264 343 246 314 246C291 246 273 262 266 286C263 298 268 334 278 366C325 346 356 322 374 300Z" />
      </g>

      {/* Electric blue subtle connection arc between the profiles */}
      <path
        d="M214 254C232 244 280 244 298 254"
        stroke="#27B8FF"
        strokeWidth="7"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Small vibrant pink heart floating above the two profiles */}
      <path
        d="M256 196C256 196 226 174 226 153C226 141 236 132 247 132C252 132 255 135 256 138C257 135 260 132 265 132C276 132 286 141 286 153C286 174 256 196 256 196Z"
        fill="#FF2D8D"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Vector "ANBU" wordmark where the letter 'A' contains a clean heart-shaped cutout.
 */
export const AnbuWordmarkSvg: React.FC<{
  className?: string;
  height?: number;
}> = ({ className, height = 34 }) => {
  return (
    <svg
      height={height}
      viewBox="0 0 240 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('w-auto shrink-0', className)}
      aria-label="ANBU"
    >
      {/* Stylized A with heart cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M28 5C30.5 5 32.5 6.4 33.6 8.8L51.5 47.5C52.1 48.8 51.1 50 49.6 50H40.4C39 50 37.9 49.2 37.3 47.9L34.4 41.2H21.6L18.7 47.9C18.1 49.2 17 50 15.6 50H6.4C4.9 50 3.9 48.8 4.5 47.5L22.4 8.8C23.5 6.4 25.5 5 28 5ZM28 33.4C28 33.4 21.8 28.9 21.8 24.4C21.8 22.1 23.6 20.4 25.7 20.4C27 20.4 27.7 21.2 28 21.9C28.3 21.2 29 20.4 30.3 20.4C32.4 20.4 34.2 22.1 34.2 24.4C34.2 28.9 28 33.4 28 33.4Z"
        fill="currentColor"
      />
      {/* Tiny glowing heart accent inside A counter */}
      <path
        d="M28 32.4C28 32.4 22.8 28.5 22.8 24.7C22.8 22.8 24.2 21.4 25.9 21.4C26.9 21.4 27.6 22 28 22.7C28.4 22 29.1 21.4 30.1 21.4C31.8 21.4 33.2 22.8 33.2 24.7C33.2 28.5 28 32.4 28 32.4Z"
        fill="#FF2D8D"
      />

      {/* Bold N */}
      <path
        d="M64 49V6H73.6L93.8 32.6V6H103.2V49H94L73.4 22V49H64Z"
        fill="currentColor"
      />

      {/* Bold B */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M119 6H139.2C148.5 6 154.6 10.6 154.6 17.8C154.6 22.4 151.9 25.8 147.6 27.2C152.9 28.6 156.2 32.4 156.2 37.8C156.2 45.1 149.7 49 139.8 49H119V6ZM128.8 14V23.5H137.8C142.2 23.5 144.8 21.8 144.8 18.7C144.8 15.6 142.2 14 137.8 14H128.8ZM128.8 31.1V41H138.8C143.6 41 146.4 39.2 146.4 36C146.4 32.8 143.6 31.1 138.8 31.1H128.8Z"
        fill="currentColor"
      />

      {/* Bold U */}
      <path
        d="M171.5 6H181.5V31.4C181.5 37.7 185.4 41.3 191.5 41.3C197.6 41.3 201.5 37.7 201.5 31.4V6H211.5V31.7C211.5 43.3 203.5 50 191.5 50C179.5 50 171.5 43.3 171.5 31.7V6Z"
        fill="currentColor"
      />
    </svg>
  );
};

export const AnbuLogo: React.FC<AnbuLogoProps> = ({
  variant = 'header',
  className,
  showTagline = true,
}) => {
  if (variant === 'icon') {
    return <AnbuMarkSvg size={64} roundedSquare className={className} />;
  }

  if (variant === 'splash') {
    return (
      <div className={cn('flex flex-col items-center text-center', className)}>
        <div className="relative rounded-[28px] p-1 shadow-[0_18px_48px_rgba(39,184,255,0.28)]">
          <AnbuMarkSvg size={108} roundedSquare />
        </div>
        <div className="mt-6 flex flex-col items-center">
          <AnbuWordmarkSvg height={46} className="text-white" />
          <span className="tamil-text mt-1 text-lg font-semibold tracking-wide text-[#FF2D8D]">
            அன்பு
          </span>
          {showTagline && (
            <p className="mt-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#27B8FF]">
              Connect • Chat • Meet
            </p>
          )}
        </div>
      </div>
    );
  }

  // Transparent header lockup (compact single-line horizontal mark)
  return (
    <div className={cn('inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap', className)}>
      <AnbuMarkSvg size={32} roundedSquare={false} className="shrink-0" />
      <div className="flex items-center gap-1.5">
        <AnbuWordmarkSvg height={20} className="text-[#240047] dark:text-white" />
        <span className="tamil-text text-sm font-semibold text-[#FF2D8D]">அன்பு</span>
      </div>
    </div>
  );
};
