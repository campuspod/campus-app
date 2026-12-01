import styles from "./quiz-hub.module.scss";

/**
 * Refined geometric grid and thin vector trophy emblem for the Quiz Hub hero banner.
 * Adapts smoothly to dark and light themes via CSS custom properties.
 */
export function QuizHeroArt() {
  return (
    <svg className={styles.heroArt} viewBox="0 0 280 144" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="qh-glow" cx="72%" cy="52%" r="55%">
          <stop offset="0%" stopColor="var(--qh-glow-core)" />
          <stop offset="64%" stopColor="var(--qh-glow-mid)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <linearGradient id="qh-trophy" x1="158" y1="24" x2="232" y2="116" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--qh-trophy-hi)" />
          <stop offset="100%" stopColor="var(--qh-trophy-lo)" />
        </linearGradient>
      </defs>

      <ellipse cx="198" cy="72" rx="108" ry="68" fill="url(#qh-glow)" />

      {/* Subtle perspective grid lines */}
      <g stroke="var(--qh-grid)" strokeWidth="0.8">
        <line x1="80" y1="30" x2="270" y2="30" />
        <line x1="56" y1="58" x2="274" y2="58" />
        <line x1="40" y1="86" x2="276" y2="86" />
        <line x1="20" y1="114" x2="278" y2="114" />
        <line x1="120" y1="14" x2="72" y2="132" />
        <line x1="164" y1="14" x2="140" y2="132" />
        <line x1="208" y1="14" x2="210" y2="132" />
        <line x1="250" y1="14" x2="272" y2="132" />
      </g>

      {/* Subtle architectural concentric ring */}
      <circle cx="198" cy="68" r="46" stroke="var(--qh-ring)" strokeWidth="0.9" strokeDasharray="3 4" />

      {/* Crisp thin trophy cup */}
      <path
        d="M 173 34 H 223 V 60 C 223 75 212 85 198 85 C 184 85 173 75 173 60 V 34 Z"
        fill="var(--qh-trophy-fill)"
        stroke="url(#qh-trophy)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M 173 42 H 162 C 159.5 42 157.5 44.5 157.5 48 C 157.5 57 164 63 173 64"
        stroke="url(#qh-trophy)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 223 42 H 234 C 236.5 42 238.5 44.5 238.5 48 C 238.5 57 232 63 223 64"
        stroke="url(#qh-trophy)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line x1="170" y1="34" x2="226" y2="34" stroke="url(#qh-trophy)" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="198" y1="85" x2="198" y2="103" stroke="url(#qh-trophy)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 184 103 H 212 L 216 112 H 180 L 184 103 Z" fill="var(--qh-trophy-fill)" stroke="url(#qh-trophy)" strokeWidth="1.6" strokeLinejoin="round" />
      <line x1="175" y1="112" x2="221" y2="112" stroke="url(#qh-trophy)" strokeWidth="1.8" strokeLinecap="round" />

      {/* Minimal interior star */}
      <path
        d="M 198 48 L 200.6 54 L 207 54.6 L 202.1 58.9 L 203.5 65.1 L 198 61.8 L 192.5 65.1 L 193.9 58.9 L 189 54.6 L 195.4 54 Z"
        stroke="var(--qh-trophy-hi)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}
