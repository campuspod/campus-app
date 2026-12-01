import styles from "./rankings-view.module.scss";

/**
 * Refined non-cartoonish line & light-wave emblem for the /rankings hero banner.
 * Adapts strokes, highlights, and radial glow to dark and light themes via CSS vars.
 */
export function RankingsBannerArt() {
  return (
    <svg
      className={styles.bannerArt}
      viewBox="0 0 320 156"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="rk-glow-grad" cx="70%" cy="52%" r="54%">
          <stop offset="0%" stopColor="var(--rk-glow-core)" />
          <stop offset="62%" stopColor="var(--rk-glow-mid)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <linearGradient id="rk-wave-grad" x1="0" y1="140" x2="320" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="transparent" />
          <stop offset="45%" stopColor="var(--rk-wave-a)" />
          <stop offset="100%" stopColor="var(--rk-wave-b)" />
        </linearGradient>
        <linearGradient id="rk-trophy-grad" x1="185" y1="26" x2="265" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--rk-trophy-hi)" />
          <stop offset="100%" stopColor="var(--rk-trophy-lo)" />
        </linearGradient>
      </defs>

      {/* Subtle ambient depth glow */}
      <ellipse cx="222" cy="78" rx="115" ry="74" fill="url(#rk-glow-grad)" />

      {/* Flowing hairline acoustic/orbital waves matching Campus Pod visual family */}
      <path d="M 10 138 C 92 128 148 76 238 86 C 276 90 302 74 324 54" stroke="url(#rk-wave-grad)" strokeWidth="1.35" />
      <path d="M 28 152 C 118 142 170 96 254 104 C 288 107 308 92 326 78" stroke="url(#rk-wave-grad)" strokeWidth="1" opacity="0.65" />
      <path d="M 74 148 C 148 118 205 112 318 134" stroke="url(#rk-wave-grad)" strokeWidth="1" opacity="0.45" />

      {/* Delicate concentric measurement rings */}
      <circle cx="224" cy="72" r="58" stroke="var(--rk-ring)" strokeWidth="1" />
      <circle cx="224" cy="72" r="41" stroke="var(--rk-ring)" strokeWidth="0.9" strokeDasharray="3 4" />

      {/* Subtle architectural laurel arcs (thin, minimal — never chunky/cartoonish) */}
      <path d="M 176 96 C 164 80 163 55 176 37" stroke="var(--rk-laurel)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M 182 102 C 174 87 174 63 183 47" stroke="var(--rk-laurel)" strokeWidth="1.05" strokeLinecap="round" opacity="0.7" />
      <path d="M 272 96 C 284 80 285 55 272 37" stroke="var(--rk-laurel)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M 266 102 C 274 87 274 63 265 47" stroke="var(--rk-laurel)" strokeWidth="1.05" strokeLinecap="round" opacity="0.7" />

      {/* Clean thin vector trophy silhouette */}
      <path
        d="M 198 35 H 250 V 62 C 250 78 238.5 89 224 89 C 209.5 89 198 78 198 62 V 35 Z"
        fill="var(--rk-trophy-fill)"
        stroke="url(#rk-trophy-grad)"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      {/* Left & right thin handles */}
      <path
        d="M 198 43 H 187 C 184 43 182 45.5 182 49 C 182 58.5 188.5 65 198 66"
        stroke="url(#rk-trophy-grad)"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 250 43 H 261 C 264 43 266 45.5 266 49 C 266 58.5 259.5 65 250 66"
        stroke="url(#rk-trophy-grad)"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rim + stem + pedestal */}
      <line x1="195" y1="35" x2="253" y2="35" stroke="url(#rk-trophy-grad)" strokeWidth="1.85" strokeLinecap="round" />
      <line x1="224" y1="89" x2="224" y2="108" stroke="url(#rk-trophy-grad)" strokeWidth="1.85" strokeLinecap="round" />
      <path d="M 210 108 H 238 L 242 117 H 206 L 210 108 Z" fill="var(--rk-trophy-fill)" stroke="url(#rk-trophy-grad)" strokeWidth="1.65" strokeLinejoin="round" />
      <line x1="201" y1="117" x2="247" y2="117" stroke="url(#rk-trophy-grad)" strokeWidth="1.85" strokeLinecap="round" />

      {/* Minimal crisp star crest inside cup */}
      <path
        d="M 224 51 L 226.7 57.1 L 233.3 57.7 L 228.3 62.1 L 229.8 68.5 L 224 65.1 L 218.2 68.5 L 219.7 62.1 L 214.7 57.7 L 221.3 57.1 Z"
        stroke="var(--rk-trophy-hi)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />

      {/* Crisp small accent sparkles */}
      <circle cx="288" cy="40" r="2" fill="var(--rk-trophy-hi)" opacity="0.8" />
      <circle cx="164" cy="46" r="1.5" fill="var(--rk-trophy-hi)" opacity="0.6" />
    </svg>
  );
}
