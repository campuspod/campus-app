import styles from "./page-hero.module.scss";

/**
 * Section glyphs for the hero art: thin, hand-set line drawings on a 64-unit grid.
 * Decorative only (no people, numbers or names) — see docs/features/F17-themed-redesign.
 */
const GLYPHS = {
  learning: (
    <>
      <path d="M8 22 32 12l24 10-24 10L8 22Z" />
      <path d="M18 27v11c0 4 6.3 7 14 7s14-3 14-7V27" />
      <path d="M56 22v14" />
      <circle cx="56" cy="39" r="2" />
    </>
  ),
  practice: (
    <>
      <rect x="10" y="10" width="44" height="44" rx="10" />
      <path d="M25 26a7 7 0 1 1 10 6.3c-2 1-3 2.4-3 4.7v1" />
      <circle cx="32" cy="45" r="1.6" />
    </>
  ),
  hackathons: (
    <>
      <path d="m22 20-12 12 12 12" />
      <path d="m42 20 12 12-12 12" />
      <path d="m36 14-8 36" />
    </>
  ),
  explore: (
    <>
      <circle cx="28" cy="28" r="15" />
      <path d="m39 39 14 14" />
      <path d="M21 28a7 7 0 0 1 7-7" />
    </>
  ),
  teams: (
    <>
      <circle cx="22" cy="24" r="7" />
      <circle cx="42" cy="24" r="7" />
      <path d="M8 50c1-8 7-13 14-13s13 5 14 13" />
      <path d="M32 40c2.5-2 6-3 10-3 7 0 13 5 14 13" />
    </>
  ),
  messages: (
    <>
      <path d="M10 16h34a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H26l-10 8v-8h-6a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6Z" />
      <path d="M17 27h22" />
      <path d="M17 34h14" />
      <path d="M54 26h2a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2v6l-6-6" />
    </>
  ),
  events: (
    <>
      <rect x="10" y="14" width="44" height="40" rx="7" />
      <path d="M10 26h44" />
      <path d="M22 8v10M42 8v10" />
      <path d="m27 40 4 4 8-9" />
    </>
  ),
  dsa: (
    <>
      <circle cx="32" cy="12" r="5" />
      <circle cx="16" cy="34" r="5" />
      <circle cx="48" cy="34" r="5" />
      <circle cx="9" cy="54" r="4" />
      <circle cx="25" cy="54" r="4" />
      <path d="m28.5 15.5-9 15M35.5 15.5l9 15M13.5 38.5 10.5 50M18.5 38.5l4 12" />
    </>
  ),
  opportunities: (
    <>
      <rect x="8" y="20" width="48" height="34" rx="6" />
      <path d="M24 20v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6" />
      <path d="M8 34h48" />
      <rect x="28" y="30" width="8" height="8" rx="2" />
    </>
  ),
  skills: (
    <>
      <path d="M10 54V10" />
      <path d="M10 54h46" />
      <path d="m16 44 10-10 9 6 17-20" />
      <circle cx="26" cy="34" r="2.4" />
      <circle cx="35" cy="40" r="2.4" />
      <circle cx="52" cy="20" r="2.4" />
    </>
  ),
  revision: (
    <>
      <path d="M50 24a20 20 0 1 0 2 14" />
      <path d="M52 12v12H40" />
      <path d="M32 22v11l7 5" />
    </>
  ),
  plan: (
    <>
      <rect x="10" y="12" width="44" height="42" rx="6" />
      <path d="M10 24h44M22 8v8M42 8v8" />
      <path d="m20 38 6 6 12-12" />
    </>
  ),
  interview: (
    <>
      <rect x="8" y="12" width="34" height="24" rx="6" />
      <path d="M16 36v8l8-8" />
      <rect x="26" y="28" width="30" height="20" rx="6" />
      <path d="M48 48v7l-7-7" />
    </>
  ),
  privacy: (
    <>
      <path d="M32 8 12 16v14c0 12 8.5 21 20 26 11.5-5 20-14 20-26V16L32 8Z" />
      <rect x="24" y="28" width="16" height="13" rx="3" />
      <path d="M27 28v-4a5 5 0 0 1 10 0v4" />
    </>
  ),
  rewards: (
    <>
      <rect x="10" y="26" width="44" height="28" rx="5" />
      <path d="M6 18h52v8H6z" />
      <path d="M32 18v36" />
      <path d="M32 18c-4-8-14-10-14-3 0 4 8 3 14 3Zm0 0c4-8 14-10 14-3 0 4-8 3-14 3Z" />
    </>
  ),
};

function HeroArt({ art }) {
  const glyph = GLYPHS[art] ?? GLYPHS.learning;
  return (
    <svg className={styles.art} viewBox="0 0 260 130" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`ph-glow-${art}`} cx="72%" cy="50%" r="55%">
          <stop offset="0%" stopColor="var(--ph-glow-core)" />
          <stop offset="55%" stopColor="var(--ph-glow-mid)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="260" height="130" fill={`url(#ph-glow-${art})`} />
      {/* perspective floor */}
      <g className={styles.grid}>
        <path d="M40 130 120 84M90 130l50-46M140 130l20-46M190 130l-10-46M240 130l-40-46M260 112l-40-28" />
        <path d="M70 112h200M100 98h170M120 88h150" />
      </g>
      {/* orbit rings */}
      <g className={styles.rings}>
        <ellipse cx="186" cy="62" rx="64" ry="50" />
        <ellipse cx="186" cy="62" rx="44" ry="34" />
      </g>
      <g className={styles.sparks}>
        <path d="M108 26v8M104 30h8" />
        <path d="M244 18v6M241 21h6" />
        <circle cx="128" cy="58" r="1.6" />
        <circle cx="236" cy="96" r="1.6" />
      </g>
      <g className={styles.glyph} transform="translate(154 30)">
        {glyph}
      </g>
    </svg>
  );
}

/**
 * Quiz-Hub-style page hero shared by the F17 member sections. Follows the
 * AppShell light/dark palette; `children` render as the right-side actions.
 */
export function PageHero({ label, title, lead, art = "learning", children, headingId = `ph-${art}-title`, compact = false }) {
  return (
    <section className={styles.hero} aria-labelledby={headingId} data-compact={compact || undefined}>
      <div className={styles.copy}>
        {label && !compact ? <p className={styles.label}>{label}</p> : null}
        <h1 id={headingId} className={styles.title}>{title}</h1>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
        {children ? <div className={styles.actions}>{children}</div> : null}
      </div>
      <HeroArt art={art} />
    </section>
  );
}
