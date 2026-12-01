import Link from "next/link";
import { Icon } from "@/components/admin/icons";
import { LogoMark } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import styles from "../../app/(auth)/auth-layout.module.scss";

const SHOWCASE_TILES = [
  { icon: "code", label: "Hackathons", href: "/explore#hackathons" },
  { icon: "trophy", label: "Quizzes &\nDSA", href: "/register?next=/quizzes" },
  { icon: "people", label: "Find Teams", href: "/register?next=/teams" },
  { icon: "gift", label: "Rewards", href: "/register?next=/rewards" },
];

/**
 * Full-bleed atmospheric backdrop with sweeping curved folds and luminous edge highlights.
 * Renders distinct dark/light light-curves sharing identical geometry (toggled via CSS).
 */
export function AuthBackdrop() {
  // Primary sweeping crescent fold + secondary depth fold + sweeping bottom fluid wave.
  const crescentEdge = "M 332 -30 C 570 140 645 360 545 585 C 470 740 355 815 270 855";
  const crescentFill = `${crescentEdge} L -60 855 L -60 -30 Z`;
  const centerFold = "M 690 -30 C 585 210 580 515 735 845 L 1500 845 L 1500 -30 Z";
  const bottomWaveEdge = "M -40 650 C 90 622 175 616 250 634 C 425 676 585 776 800 778 C 1035 780 1245 660 1490 520";
  const bottomWaveFill = `${bottomWaveEdge} L 1490 850 L -40 850 Z`;

  return (
    <svg
      className={styles.backdrop}
      viewBox="0 0 1440 810"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="ab-blur-xl" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="36" />
        </filter>
        <filter id="ab-blur-md" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id="ab-blur-sm" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="3" />
        </filter>

        {/* Dark palette gradients */}
        <radialGradient id="ab-dark-crescent" cx="88%" cy="38%" r="72%" fx="92%" fy="36%">
          <stop offset="0" stopColor="#81270f" stopOpacity="0.48" />
          <stop offset="0.32" stopColor="#2a1009" stopOpacity="0.88" />
          <stop offset="0.72" stopColor="#100d0b" />
          <stop offset="1" stopColor="#09090a" />
        </radialGradient>
        <linearGradient id="ab-dark-fold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#121214" />
          <stop offset="0.6" stopColor="#0e0d0d" />
          <stop offset="1" stopColor="#140e0a" />
        </linearGradient>
        <linearGradient id="ab-dark-arc-stroke" x1="0.2" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#d24018" stopOpacity="0.15" />
          <stop offset="0.36" stopColor="#e49e8a" stopOpacity="0.96" />
          <stop offset="0.54" stopColor="#efd3cb" stopOpacity="1" />
          <stop offset="0.74" stopColor="#d77357" stopOpacity="0.75" />
          <stop offset="1" stopColor="#5a1b0a" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="ab-dark-wave-stroke" x1="0" y1="0.4" x2="1" y2="0.5">
          <stop offset="0" stopColor="#e5a491" stopOpacity="0.78" />
          <stop offset="0.14" stopColor="#f1d7cf" stopOpacity="1" />
          <stop offset="0.35" stopColor="#dc836a" stopOpacity="0.85" />
          <stop offset="0.58" stopColor="#962d11" stopOpacity="0.22" />
          <stop offset="0.82" stopColor="#e64b1f" stopOpacity="0.32" />
          <stop offset="1" stopColor="#df8d76" stopOpacity="0.48" />
        </linearGradient>
        <radialGradient id="ab-dark-wave-fill" cx="15%" cy="18%" r="75%">
          <stop offset="0" stopColor="#e64b1f" stopOpacity="0.5" />
          <stop offset="0.32" stopColor="#451508" stopOpacity="0.72" />
          <stop offset="0.68" stopColor="#0e0b09" stopOpacity="0.95" />
          <stop offset="1" stopColor="#08080a" />
        </radialGradient>
        <radialGradient id="ab-dark-right-glow" cx="84%" cy="88%" r="48%">
          <stop offset="0" stopColor="#db7f65" stopOpacity="0.26" />
          <stop offset="0.45" stopColor="#7e270f" stopOpacity="0.1" />
          <stop offset="1" stopColor="#09090b" stopOpacity="0" />
        </radialGradient>

        {/* Light palette gradients */}
        <linearGradient id="ab-light-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6f8" />
          <stop offset="0.55" stopColor="#fbf2f4" />
          <stop offset="1" stopColor="#f7e8e4" />
        </linearGradient>
        <radialGradient id="ab-light-crescent" cx="92%" cy="38%" r="78%">
          <stop offset="0" stopColor="#eec1b4" stopOpacity="0.72" />
          <stop offset="0.35" stopColor="#f6e5e0" stopOpacity="0.85" />
          <stop offset="0.75" stopColor="#fff5f7" />
          <stop offset="1" stopColor="#fffaf5" />
        </radialGradient>
        <linearGradient id="ab-light-fold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6f8" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#fffdf9" stopOpacity="0.96" />
          <stop offset="1" stopColor="#faecef" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="ab-light-arc-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e49e8a" stopOpacity="0.15" />
          <stop offset="0.42" stopColor="#e49e8a" stopOpacity="0.7" />
          <stop offset="0.65" stopColor="#e7aa9a" stopOpacity="0.48" />
          <stop offset="1" stopColor="#f1d9d2" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="ab-light-arc-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf9" stopOpacity="0.4" />
          <stop offset="0.48" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="0.8" stopColor="#f6e5e1" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fffaf5" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="ab-light-wave-fill" x1="0.08" y1="0" x2="0.72" y2="0.95">
          <stop offset="0" stopColor="#e5a18f" stopOpacity="0.85" />
          <stop offset="0.24" stopColor="#ebb8a9" stopOpacity="0.8" />
          <stop offset="0.56" stopColor="#f6e5e0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff9f3" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="ab-light-wave-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fcf5f7" stopOpacity="0.9" />
          <stop offset="0.18" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.55" stopColor="#f2d9d3" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id="ab-light-right-glow" cx="85%" cy="84%" r="48%">
          <stop offset="0" stopColor="#e9afa0" stopOpacity="0.34" />
          <stop offset="0.5" stopColor="#f0d4cd" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fffaf5" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* -------- DARK THEME CURVES -------- */}
      <g className={styles.artDark}>
        <rect width="1440" height="810" fill="#08080a" />
        <path d={centerFold} fill="url(#ab-dark-fold)" />
        <path d={crescentFill} fill="url(#ab-dark-crescent)" />
        <rect width="1440" height="810" fill="url(#ab-dark-right-glow)" />

        {/* Arc volumetric bloom + luminous rim */}
        <path d={crescentEdge} fill="none" stroke="url(#ab-dark-arc-stroke)" strokeWidth="48" filter="url(#ab-blur-xl)" opacity="0.55" />
        <path d={crescentEdge} fill="none" stroke="url(#ab-dark-arc-stroke)" strokeWidth="14" filter="url(#ab-blur-md)" opacity="0.75" />
        <path d={crescentEdge} fill="none" stroke="url(#ab-dark-arc-stroke)" strokeWidth="2.4" filter="url(#ab-blur-sm)" />
        <path d={crescentEdge} fill="none" stroke="url(#ab-dark-arc-stroke)" strokeWidth="1.3" />

        {/* Bottom fluid wave + luminous molten ridge */}
        <path d={bottomWaveFill} fill="url(#ab-dark-wave-fill)" />
        <path d={bottomWaveEdge} fill="none" stroke="url(#ab-dark-wave-stroke)" strokeWidth="52" filter="url(#ab-blur-xl)" opacity="0.72" />
        <path d={bottomWaveEdge} fill="none" stroke="url(#ab-dark-wave-stroke)" strokeWidth="14" filter="url(#ab-blur-md)" opacity="0.88" />
        <path d={bottomWaveEdge} fill="none" stroke="url(#ab-dark-wave-stroke)" strokeWidth="2.4" filter="url(#ab-blur-sm)" />
        <path d={bottomWaveEdge} fill="none" stroke="url(#ab-dark-wave-stroke)" strokeWidth="1.3" />
      </g>

      {/* -------- LIGHT THEME CURVES -------- */}
      <g className={styles.artLight}>
        <rect width="1440" height="810" fill="url(#ab-light-base)" />
        <path d={centerFold} fill="url(#ab-light-fold)" />
        <path d={crescentFill} fill="url(#ab-light-crescent)" />
        <rect width="1440" height="810" fill="url(#ab-light-right-glow)" />

        {/* Subtle curved highlight edge along center fold behind card */}
        <path d="M 690 -30 C 585 210 580 515 735 845" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.7" filter="url(#ab-blur-sm)" />

        {/* Arc soft apricot glow + silk specular edge */}
        <path d={crescentEdge} fill="none" stroke="url(#ab-light-arc-glow)" strokeWidth="36" filter="url(#ab-blur-xl)" opacity="0.62" />
        <path d={crescentEdge} fill="none" stroke="url(#ab-light-arc-glow)" strokeWidth="10" filter="url(#ab-blur-md)" opacity="0.65" />
        <path d={crescentEdge} fill="none" stroke="url(#ab-light-arc-rim)" strokeWidth="2.4" filter="url(#ab-blur-sm)" />
        <path d={crescentEdge} fill="none" stroke="url(#ab-light-arc-rim)" strokeWidth="1.3" />

        {/* Bottom silk peach wave + soft bright ridge */}
        <path d={bottomWaveFill} fill="url(#ab-light-wave-fill)" />
        <path d={bottomWaveEdge} fill="none" stroke="#e5a493" strokeWidth="32" filter="url(#ab-blur-xl)" opacity="0.4" />
        <path d={bottomWaveEdge} fill="none" stroke="url(#ab-light-wave-rim)" strokeWidth="2.6" filter="url(#ab-blur-sm)" />
        <path d={bottomWaveEdge} fill="none" stroke="url(#ab-light-wave-rim)" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

/**
 * Shared dual-theme split-showcase layout for auth pages (/login, /register,
 * /forgot-password, /setup/owner). Supports dark and light modes synced via cp-theme.
 */
export function AuthShell({ wordmark, children }) {
  return (
    <div className={styles.page}>
        <AuthBackdrop />

        <header className={styles.topBar}>
          <ThemeToggle className={styles.themeBtn} />
          <Link href="/" className={styles.back}>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
              <path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to home
          </Link>
        </header>

        <div className={styles.shell}>
          <aside className={styles.showcase} aria-label="Platform highlights">
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowBar} aria-hidden="true" />
              <span className={styles.eyebrowText}>THE STUDENT COMMUNITY PLATFORM</span>
            </div>

            <p className={styles.heroTitle}>
              Build. Compete.
              <br />
              Learn. <span className={styles.grow}>Grow.</span>
            </p>

            <p className={styles.heroLead}>
              One platform for hackathons, events, quizzes, team creation and real career rewards.
            </p>

            <div className={styles.tiles}>
              {SHOWCASE_TILES.map((item) => (
                <Link key={item.label} href={item.href} className={styles.tile}>
                  <span className={styles.tileIcon} aria-hidden="true">
                    <Icon name={item.icon} size={24} />
                  </span>
                  <span className={styles.tileLabel}>{item.label}</span>
                </Link>
              ))}
            </div>
          </aside>

          <main id="main" className={styles.formCol}>
            <Link href="/" className={styles.brand} aria-label={`${wordmark} home`}>
              <LogoMark size={34} />
              <span className={styles.brandWord}>{wordmark}</span>
            </Link>
            {children}
          </main>
        </div>
      </div>
  );
}
