import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/admin/icons";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { SocialLinks } from "@/components/public/SocialLinks";
import { definition } from "@/lib/shared/seo";
import heroPhoto from "../../../public/images/hero-students-brick.jpg";
import styles from "./landing.module.scss";

// Landing page — owner designs (2026-11-30), one layout in a light and a dark theme.
// All copy is interface copy; nothing here is user data. Leaderboard rows come from
// published ranking snapshots only.

const LEADERBOARD_STATE = {
  unconfigured: "Standings aren't available yet. They appear once the platform is live and a ranking period is published.",
  empty: "No standings have been published yet. The first standings appear after a ranking period closes.",
  error: "Standings couldn't be loaded right now. Please try again later.",
};

const FEATURES = [
  { icon: "trophy", title: "Hackathons", href: "/explore#hackathons" },
  { icon: "code", title: "Quizzes & DSA", href: "/register?next=/quizzes" },
  { icon: "people", title: "Find Teams", href: "/register?next=/teams" },
  { icon: "calendar", title: "Events", href: "/explore#events" },
  { icon: "bars", title: "Rankings", href: "/register?next=/rankings" },
  { icon: "gift", title: "Rewards", href: "/register?next=/rewards" },
];

const STEPS = [
  { icon: "user", title: "Join", text: "Sign up with your college email" },
  { icon: "layers", title: "Explore", text: "Discover hackathons, events & quizzes" },
  { icon: "code", title: "Participate", text: "Compete, learn and collaborate" },
  { icon: "trophy", title: "Earn", text: "Win rewards, internships and recognition" },
];

const WHY = [
  { icon: "rocket", title: "All-in-One Platform", text: "Learn, compete, collaborate and showcase." },
  { icon: "layers", title: "Skill Growth", text: "From daily practice to real challenges." },
  { icon: "people", title: "Strong Community", text: "Connect with talented peers across colleges." },
  { icon: "award", title: "Real Rewards", text: "Earn internships, rewards and recognition." },
];

const FOOTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#features", label: "Features" },
  { href: "/explore", label: "Explore" },
  { href: "/community", label: "Community" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
];

function Arrow({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "Turn Practice into" + orange "Real Progress." (last two words orange). */
function SplitTitle({ text }) {
  const words = String(text || "").trim().split(/\s+/);
  const cut = Math.max(0, words.length - 2);
  return (
    <>
      {cut ? <span className={styles.block}>{words.slice(0, cut).join(" ")}</span> : null}{" "}
      <span className={styles.accent}>{words.slice(cut).join(" ")}</span>
    </>
  );
}

function Leaderboard({ result }) {
  return (
    <section className={styles.board} aria-labelledby="board-title">
      <div className={styles.boardHead}>
        <h3 id="board-title" className={styles.boardTitle}>
          <Icon name="trophy" size={24} />
          College Leaderboard
        </h3>
        <Link href="/register?next=/rankings" className={styles.boardAll}>
          View All <Arrow size={14} />
        </Link>
      </div>
      {result.status === "ok" ? (
        <ol className={styles.boardList}>
          {result.data.rows.map((row) => (
            <li key={row.rank} className={styles.boardRow}>
              <span className={styles.rank} data-rank={row.rank}>
                {row.rank}
              </span>
              <span className={styles.boardName}>{row.name}</span>
              <span className={styles.points}>{row.points.toLocaleString("en-IN")} pts</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.boardEmpty} role="status">
          {LEADERBOARD_STATE[result.status]}
        </p>
      )}
    </section>
  );
}

/** Product illustration: the member home as it looks — labels only, no sample numbers or names. */
function LaptopMockup() {
  const nav = ["Home", "Explore", "Hackathons", "Quizzes", "Find Team", "Rankings", "Rewards"];
  return (
    <div className={styles.laptop} aria-hidden="true">
      <div className={styles.lid}>
        <span className={styles.camera} />
        <div className={styles.screen}>
        <div className={styles.appSide}>
          <span className={styles.appLogo}>
            <LogoMark size={14} /> Campus Pod
          </span>
          <ul>
            {nav.map((n, i) => (
              <li key={n} data-active={i === 0 || undefined}>
                <span className={styles.appDot} />
                {n}
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.appMain}>
          <div className={styles.appTop}>
            <span className={styles.appBar} />
            <span className={styles.appIcons}>
              <i />
              <i />
              <i className={styles.appAvatar} />
            </span>
          </div>
          <p className={styles.appHello}>Welcome back</p>
          <p className={styles.appSub}>Continue your learning journey</p>
          <div className={styles.appCards}>
            <div className={styles.appHack}>
              <span>Upcoming hackathon</span>
              <span className={styles.appLine} />
              <em>Register now →</em>
            </div>
            <div className={styles.appQuiz}>
              <span>Daily quiz</span>
              <span className={styles.appLine} />
              <em>Start quiz →</em>
              <b>&lt;/&gt;</b>
            </div>
          </div>
          <p className={styles.appLabel}>Your progress</p>
          <div className={styles.appStats}>
            {["Events joined", "Quizzes taken", "Active teams", "College rank"].map((l) => (
              <div key={l}>
                <span className={styles.appNum} />
                <small>{l}</small>
              </div>
            ))}
          </div>
          <p className={styles.appLabel}>Upcoming events</p>
          <ul className={styles.appList}>
            {[0, 1].map((i) => (
              <li key={i}>
                <span className={styles.appDate} />
                <span className={styles.appRow}>
                  <i />
                  <i />
                </span>
                <span className={styles.appChip} />
              </li>
            ))}
          </ul>
        </div>
        </div>
      </div>
      <div className={styles.hinge} />
      <div className={styles.deck} />
    </div>
  );
}

/**
 * Landing page body. `content` is CMS landing copy (published for visitors,
 * draft in the admin preview); all of it renders as plain text.
 */
export function LandingView({ content: c, leaderboard, wordmark = "Campus Pod" }) {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <div className={styles.top}>
        <span className={styles.glow} aria-hidden="true" />
        <div className={styles.heroMedia}>
          <Image
            src={heroPhoto}
            alt="Three smiling college students in front of a campus building, with an orange arc behind them"
            className={styles.heroPhoto}
            priority
            placeholder="blur"
            sizes="(max-width: 900px) 100vw, 56vw"
          />
        </div>

        <section className={styles.hero} aria-labelledby="hero-title">
          <h1 id="hero-title" className={styles.heroTitle}>
            <span className={styles.titleWhite}>
              {c.heroLine1} {c.heroLine2}
            </span>{" "}
            <span className={styles.titleOrange}>{c.heroAccent}</span>
          </h1>
          <p className={styles.heroLead}>{c.heroLead}</p>
          <div className={styles.heroActions}>
            <Link href="/register" className={styles.ctaPrimary}>
              Get Started Free <Arrow />
            </Link>
            <a href="#how-it-works" className={styles.ctaSecondary}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M10 8.5v7l5.5-3.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
              Watch Overview
            </a>
          </div>
        </section>

      </div>

      {/* ---------- Feature strip ---------- */}
      <nav id="features" className={styles.strip} aria-label="What you can do on Campus Pod">
        <ul>
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Link href={f.href} className={styles.stripItem}>
                <Icon name={f.icon} size={26} />
                <span>{f.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className={styles.how} aria-labelledby="how-title">
        <div className={styles.howIntro}>
          <span className={styles.dash} aria-hidden="true" />
          <h2 id="how-title" className={styles.h2}>
            How It Works?
          </h2>
          <p className={styles.howLead}>{c.howTitle}</p>
        </div>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={styles.stepIcon} aria-hidden="true">
                <Icon name={s.icon} size={24} />
              </span>
              <strong className={styles.stepTitle}>
                {i + 1}. {s.title}
              </strong>
              <span className={styles.stepText}>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Leaderboard + practice ---------- */}
      <section id="community" className={styles.practice} aria-labelledby="practice-title">
        <Leaderboard result={leaderboard} />
        <div className={styles.practiceCopy}>
          <div>
            <h2 id="practice-title" className={styles.h2}>
              <SplitTitle text={c.practiceTitle} />
            </h2>
            <p className={styles.practiceLead}>{c.practiceLead}</p>
            <Link href="/register?next=/practice" className={styles.practiceBtn}>
              Practice Now <Arrow size={16} />
            </Link>
          </div>
          <span className={styles.codeTile} aria-hidden="true">
            <span>&lt;/&gt;</span>
          </span>
        </div>
      </section>

      {/* ---------- Why Campus Pod ---------- */}
      <section id="why" className={styles.why} aria-labelledby="why-title">
        <div className={styles.whyCopy}>
          <h2 id="why-title" className={styles.h2}>
            Why <span className={styles.accentInline}>{wordmark}?</span>
          </h2>
          <ul className={styles.whyList}>
            {WHY.map((w) => (
              <li key={w.title}>
                <span className={styles.whyIcon} aria-hidden="true">
                  <Icon name={w.icon} size={22} />
                </span>
                <span>
                  <strong>{w.title}</strong>
                  <span>{w.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <LaptopMockup />
      </section>

      {/* ---------- What it is (F36) ---------- */}
      <section id="what-is" className={styles.what} aria-labelledby="what-title">
        <h2 id="what-title" className={styles.h2}>
          What is <span className={styles.accentInline}>{wordmark}?</span>
        </h2>
        <p className={styles.whatText}>
          {definition(wordmark)} <Link href="/faq">Read the FAQ</Link>
        </p>
      </section>

      {/* ---------- Closing call to action ---------- */}
      <section className={styles.cta} aria-labelledby="cta-title">
        <h2 id="cta-title" className={styles.ctaTitle}>
          Ready to Build, Compete{" "}
          <br />
          and Grow with <span className={styles.accentInline}>{wordmark}?</span>
        </h2>
        <p className={styles.ctaText}>Join a growing community of college students, developers and innovators.</p>
        <Link href="/register" className={styles.ctaPrimary}>
          Get Started Free <Arrow />
        </Link>
      </section>
    </>
  );
}

/** Landing footer (themed): logo + tagline, page links. */
export function LandingFooter({ wordmark = "Campus Pod" }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerBrand}>
          <Logo wordmark={wordmark} />
          <span>The Student Community Platform</span>
        </div>
        <nav aria-label="Footer" className={styles.footerNav}>
          {FOOTER_LINKS.map((l) => (
            <a key={l.label} href={l.href}>
              {l.label}
            </a>
          ))}
          <Link href="/login">Log In</Link>
          <Link href="/register">Register</Link>
          <SocialLinks />
        </nav>
      </div>
    </footer>
  );
}
