import React from 'react';

/**
 * Bespoke Royal Shushan Palace SVG Title Lockup emblem.
 */
export function RoyalTitleEmblem() {
  return (
    <svg
      viewBox="0 0 560 190"
      className="w-full max-w-[520px] h-auto select-none drop-shadow-[0_10px_24px_rgba(15,6,2,0.85)]"
      role="img"
      aria-label="הבריחה מארמון אחשוורוש"
    >
      <defs>
        <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff2b2" />
          <stop offset="48%" stopColor="#eab949" />
          <stop offset="100%" stopColor="#a86d16" />
        </linearGradient>
        <linearGradient id="crimsonRibbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5e0d1d" />
          <stop offset="50%" stopColor="#991930" />
          <stop offset="100%" stopColor="#5e0d1d" />
        </linearGradient>
      </defs>

      {/* Royal Persian Crown silhouette above title */}
      <g transform="translate(280, 42)">
        <path
          d="M-46,16 L-56,-14 L-26,0 L0,-28 L26,0 L56,-14 L46,16 Z"
          fill="url(#goldFill)"
          stroke="#3b1d07"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect
          x="-46"
          y="14"
          width="92"
          height="10"
          rx="3"
          fill="#8c172c"
          stroke="#f3cc6d"
          strokeWidth="2"
        />
        <circle cx="0" cy="-30" r="5" fill="#fff2b2" stroke="#3b1d07" strokeWidth="2" />
        <circle cx="-56" cy="-15" r="4" fill="#fff2b2" stroke="#3b1d07" strokeWidth="1.5" />
        <circle cx="56" cy="-15" r="4" fill="#fff2b2" stroke="#3b1d07" strokeWidth="1.5" />
        <circle cx="0" cy="4" r="4.5" fill="#e11d48" stroke="#fff2b2" strokeWidth="1.5" />
        <circle cx="-24" cy="7" r="3.5" fill="#2563eb" stroke="#fff2b2" strokeWidth="1.2" />
        <circle cx="24" cy="7" r="3.5" fill="#2563eb" stroke="#fff2b2" strokeWidth="1.2" />
      </g>

      {/* Ornamental palace arch flourish behind title */}
      <path
        d="M52,92 Q280,60 508,92"
        fill="none"
        stroke="url(#goldFill)"
        strokeWidth="2.5"
        opacity="0.85"
      />

      {/* Crimson Royal Plaque */}
      <path
        d="M36,96 L524,96 L508,154 L52,154 Z"
        fill="url(#crimsonRibbon)"
        stroke="url(#goldFill)"
        strokeWidth="3.5"
      />
      <path
        d="M46,102 L514,102 L501,148 L59,148 Z"
        fill="none"
        stroke="#f7dc8d"
        strokeWidth="1"
        opacity="0.5"
      />

      {/* Rolled Megillah Gold End-Caps framing the plaque */}
      <rect x="26" y="88" width="14" height="74" rx="6" fill="url(#goldFill)" stroke="#3b1d07" strokeWidth="2.5" />
      <rect x="520" y="88" width="14" height="74" rx="6" fill="url(#goldFill)" stroke="#3b1d07" strokeWidth="2.5" />

      {/* Main Hebrew Display Lockup */}
      <text
        x="280"
        y="135"
        textAnchor="middle"
        direction="rtl"
        fill="#fff6d6"
        stroke="#2a0d05"
        strokeWidth="5"
        paintOrder="stroke fill"
        fontFamily="'Frank Ruhl Libre', Georgia, serif"
        fontWeight="900"
        fontSize="41"
      >
        הבריחה מארמון אחשוורוש
      </text>

      {/* Lower ornamental gold diamond divider */}
      <line x1="120" y1="172" x2="255" y2="172" stroke="url(#goldFill)" strokeWidth="2" />
      <line x1="305" y1="172" x2="440" y2="172" stroke="url(#goldFill)" strokeWidth="2" />
      <polygon points="280,164 290,172 280,180 270,172" fill="#ffd973" stroke="#3b1d07" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Custom world-matched Megillah Scroll pip icon (Full collected vs Empty hollow socket).
 */
export function ScrollPipIcon({ collected }: { collected: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
      <rect
        x="5"
        y="4"
        width="14"
        height="16"
        rx="2.5"
        fill={collected ? '#f6d167' : '#2b1a12'}
        stroke={collected ? '#3b1f07' : '#8c6b3a'}
        strokeWidth="2"
      />
      {/* Top & bottom scroll rollers */}
      <rect
        x="3"
        y="2.5"
        width="18"
        height="3"
        rx="1.5"
        fill={collected ? '#d69722' : '#574025'}
        stroke="#2b1606"
        strokeWidth="1.2"
      />
      <rect
        x="3"
        y="18.5"
        width="18"
        height="3"
        rx="1.5"
        fill={collected ? '#d69722' : '#574025'}
        stroke="#2b1606"
        strokeWidth="1.2"
      />
      {collected && (
        <>
          <rect x="6" y="10.5" width="12" height="3" fill="#a81b32" />
          <circle cx="12" cy="12" r="1.5" fill="#fff3b0" />
        </>
      )}
    </svg>
  );
}

export function RoyalStarIcon({ filled, size = 34 }: { filled: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={filled ? 'drop-shadow-[0_2px_6px_rgba(234,179,8,0.65)]' : ''}
    >
      <path
        d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z"
        fill={filled ? '#f6c844' : '#3d281a'}
        stroke={filled ? '#633c09' : '#735436'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M12 4.6l1.75 3.6 3.9.56"
          fill="none"
          stroke="#fff6c7"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M11 5L6 9H3v6h3l5 4V5z"
        fill="#fde6a4"
        stroke="#361c08"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {muted ? (
        <path
          d="M16 9l5 6m0-6l-5 6"
          stroke="#f87171"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M15.5 8.5a5 5 0 010 7m2.8-9.5a8.5 8.5 0 010 12"
          fill="none"
          stroke="#fde6a4"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <rect x="6" y="4.5" width="4.2" height="15" rx="1.2" fill="#fde6a4" stroke="#361c08" strokeWidth="1.6" />
      <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" fill="#fde6a4" stroke="#361c08" strokeWidth="1.6" />
    </svg>
  );
}

export function CrownBadgeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3 18L2 8l5.5 3.5L12 5l4.5 6.5L22 8l-1 10H3z"
        fill="#f4c44e"
        stroke="#3b1d07"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="3" y="18" width="18" height="2.6" rx="1" fill="#a81b32" stroke="#3b1d07" strokeWidth="1.2" />
    </svg>
  );
}

export function MusicIcon({ enabled }: { enabled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M9 17.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zm10-2a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"
        fill={enabled ? '#fde6a4' : '#8a7254'}
        stroke="#361c08"
        strokeWidth="1.4"
      />
      <path
        d="M9 17.5V6l10-2v11.5"
        fill="none"
        stroke={enabled ? '#fde6a4' : '#8a7254'}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {!enabled && (
        <path
          d="M4 4l16 16"
          stroke="#f87171"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function OrnamentGemIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon
        points="12,2.5 20,9.5 12,21.5 4,9.5"
        fill="#38bdf8"
        stroke="#3b1d07"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon points="12,2.5 16,9.5 12,14 8,9.5" fill="#bae6fd" opacity="0.85" />
      <circle cx="12" cy="9.5" r="2.2" fill="#facc15" />
    </svg>
  );
}

export function AchievementBadgeIcon({
  type,
  unlocked,
}: {
  type:
    | 'crown'
    | 'bolt'
    | 'scroll'
    | 'gem'
    | 'star'
    | 'trophy'
    | 'key'
    | 'people'
    | 'ladder'
    | 'puzzle'
    | 'compass'
    | 'coins';
  unlocked: boolean;
}) {
  const fill = unlocked ? '#f6c844' : '#574231';
  const stroke = unlocked ? '#4a2807' : '#2c1e14';

  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
      {type === 'crown' && (
        <path
          d="M3 18L2 8l5.5 3.5L12 5l4.5 6.5L22 8l-1 10H3z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}
      {type === 'bolt' && (
        <path
          d="M13 2L4.5 13h6.5l-1 9L19.5 11H13l0-9z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}
      {type === 'scroll' && (
        <>
          <rect x="5" y="4" width="14" height="16" rx="2" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <rect x="3" y="2.5" width="18" height="3" rx="1.2" fill={unlocked ? '#c9881d' : '#402f22'} stroke={stroke} strokeWidth="1.2" />
          <rect x="3" y="18.5" width="18" height="3" rx="1.2" fill={unlocked ? '#c9881d' : '#402f22'} stroke={stroke} strokeWidth="1.2" />
        </>
      )}
      {type === 'gem' && (
        <polygon
          points="12,2.5 20,9.5 12,21.5 4,9.5"
          fill={unlocked ? '#38bdf8' : '#574231'}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}
      {type === 'star' && (
        <path
          d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}
      {type === 'trophy' && (
        <>
          <path
            d="M7 4h10v5a5 5 0 01-10 0V4z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
          />
          <path
            d="M7 6H4.5a1.5 1.5 0 000 3H7m10-3h2.5a1.5 1.5 0 010 3H17M12 14v4m-3.5 2h7"
            fill="none"
            stroke={unlocked ? '#f6c844' : '#574231'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {type === 'key' && (
        <>
          <circle cx="8.5" cy="9.5" r="4.2" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <circle cx="8.5" cy="9.5" r="1.5" fill={unlocked ? '#4a2807' : '#2c1e14'} />
          <path
            d="M12.2 12.2L20 20m-2.5-2.5l2-2m-4.2-.2l1.8-1.8"
            fill="none"
            stroke={fill}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}
      {type === 'people' && (
        <>
          <circle cx="9" cy="8" r="3" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="16.2" cy="9.2" r="2.4" fill={unlocked ? '#fde047' : '#574231'} stroke={stroke} strokeWidth="1.4" />
          <path d="M4 19c0-3 2.2-5 5-5s5 2 5 5z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13.5 19c0-2.3 1.4-3.8 3.3-3.8 1.9 0 3.2 1.5 3.2 3.8z" fill={unlocked ? '#fde047' : '#574231'} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        </>
      )}
      {type === 'ladder' && (
        <>
          <path d="M7 3v18M17 3v18" stroke={fill} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M7 7h10M7 12h10M7 17h10" stroke={unlocked ? '#fbbf24' : '#574231'} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {type === 'puzzle' && (
        <path
          d="M5 6h5a2 2 0 114 0h5v5a2 2 0 110 4v5h-5a2 2 0 11-4 0H5v-5a2 2 0 110-4V6z"
          fill={unlocked ? '#c084fc' : '#574231'}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {type === 'compass' && (
        <>
          <circle cx="12" cy="12" r="9" fill={unlocked ? '#1e3a5f' : '#3a2b20'} stroke={fill} strokeWidth="2" />
          <polygon points="12,5.5 14.5,12 12,18.5 9.5,12" fill={fill} stroke={stroke} strokeWidth="1.1" />
          <polygon points="12,5.5 14.5,12 12,12" fill={unlocked ? '#ef4444' : '#574231'} />
        </>
      )}
      {type === 'coins' && (
        <>
          <ellipse cx="9.5" cy="15.5" rx="5.5" ry="3.2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="14.5" cy="12" rx="5.5" ry="3.2" fill={unlocked ? '#fde047' : '#574231'} stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="11.5" cy="8.2" rx="5.5" ry="3.2" fill={fill} stroke={stroke} strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
}

