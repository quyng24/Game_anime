interface MangaLogoProps {
  compact?: boolean;
}

export function MangaLogo({ compact = false }: MangaLogoProps) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 shrink-0 select-none" aria-label="Koma Arcade">
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <rect x="3" y="3" width="30" height="30" rx="4" fill="#14141F" />
          <rect x="1.5" y="1.5" width="30" height="30" rx="4" fill="#FBF7EE" stroke="#14141F" strokeWidth="2.5" />
          <line x1="16.5" y1="3" x2="16.5" y2="30" stroke="#14141F" strokeWidth="2" />
          <line x1="3" y1="16.5" x2="30" y2="16.5" stroke="#14141F" strokeWidth="2" />
          <rect x="3" y="3" width="12.5" height="12.5" fill="#E63946" />
          <rect x="17.5" y="17.5" width="12.5" height="12.5" fill="#F4B400" />
          <circle cx="9.25" cy="23.25" r="3" fill="#2B3A67" />
          <path d="M21 9.5L26.5 9.5M23.75 6.75L23.75 12.25" stroke="#14141F" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <span className="font-display text-lg font-extrabold tracking-tight text-[#14141F] whitespace-nowrap">
          KOMA <span className="text-[#E63946]">ARCADE</span>
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-start select-none" aria-label="Koma Arcade">
      <svg
        viewBox="0 0 340 96"
        className="w-[260px] sm:w-[320px] md:w-[360px] h-auto"
        role="img"
        aria-label="Koma Arcade"
      >
        {/* Hard ink drop shadow panel */}
        <polygon points="10,16 66,10 74,78 16,84" fill="#14141F" />
        {/* Manga panel crest */}
        <polygon
          points="5,10 61,4 69,72 11,78"
          fill="#FFFDF7"
          stroke="#14141F"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* 2x2 comic grid inside crest */}
        <path d="M35 8L40 74" stroke="#14141F" strokeWidth="2.5" />
        <path d="M9 42L65 37" stroke="#14141F" strokeWidth="2.5" />
        <polygon points="8,12 33,9.5 36,38.5 11,40.5" fill="#E63946" />
        <polygon points="41.5,39 63.5,37 66.5,69.5 42.5,72" fill="#F4B400" />
        <circle cx="23.5" cy="57" r="7.5" fill="#2B3A67" stroke="#14141F" strokeWidth="2" />
        <path d="M47 22L57 21M52 16L53 27" stroke="#14141F" strokeWidth="3" strokeLinecap="round" />

        {/* Wordmark "KOMA" */}
        <text
          x="84"
          y="46"
          fontFamily="'Bricolage Grotesque', 'Be Vietnam Pro', sans-serif"
          fontWeight="800"
          fontSize="44"
          letterSpacing="-1"
          fill="#14141F"
        >
          KOMA
        </text>
        {/* Red comic plate behind "ARCADE" */}
        <polygon points="84,54 274,50 268,86 78,89" fill="#14141F" />
        <polygon
          points="80,50 270,46 264,82 74,85"
          fill="#E63946"
          stroke="#14141F"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <text
          x="96"
          y="74"
          fontFamily="'Bricolage Grotesque', 'Be Vietnam Pro', sans-serif"
          fontWeight="800"
          fontSize="26"
          letterSpacing="3.5"
          fill="#FFFDF7"
        >
          ARCADE
        </text>
        {/* Small dynamic manga spark lines */}
        <path
          d="M284 44L300 32M288 58L310 56M281 74L296 82"
          stroke="#14141F"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
