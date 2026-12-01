export function SwisLogo({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 360 118"
      className={compact ? 'h-9 w-auto' : 'h-24 w-auto sm:h-28'}
      aria-label="SWIS"
    >
      <defs>
        <linearGradient id="swisBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <linearGradient id="swisGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      {/* Back chunky shadow */}
      <rect x="14" y="16" width="332" height="88" rx="28" fill="#0f172a" />
      {/* Vibrant emblem card */}
      <rect x="10" y="10" width="332" height="88" rx="28" fill="url(#swisBg)" stroke="#ffffff" strokeWidth="6" />
      {/* Sparkle star */}
      <path
        d="M52 30 L57 44 L71 49 L57 54 L52 68 L47 54 L33 49 L47 44 Z"
        fill="url(#swisGold)"
        stroke="#0f172a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* SWIS text lockup */}
      <text
        x="196"
        y="71"
        textAnchor="middle"
        fontFamily="Fredoka, sans-serif"
        fontWeight="700"
        fontSize="60"
        letterSpacing="4"
        fill="#0f172a"
      >
        SWIS
      </text>
      <text
        x="193"
        y="67"
        textAnchor="middle"
        fontFamily="Fredoka, sans-serif"
        fontWeight="700"
        fontSize="60"
        letterSpacing="4"
        fill="#ffffff"
      >
        SWIS
      </text>
      {/* Mini planet accent */}
      <circle cx="305" cy="36" r="10" fill="#fde047" stroke="#0f172a" strokeWidth="3" />
    </svg>
  );
}
