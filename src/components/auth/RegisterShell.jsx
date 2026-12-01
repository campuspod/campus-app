import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import { AuthBackdrop } from "./AuthShell";
import styles from "./register.module.scss";

const HIGHLIGHTS = ["Build real projects", "Compete and learn", "Find your people"];

function CheckItem({ text }) {
  return (
    <li className={styles.checkItem}>
      <span className={styles.checkIcon} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="12" height="12">
          <path d="M5 12.5 9.5 17 19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>{text}</span>
    </li>
  );
}

/** Dual-theme split shell for /register sharing the login AuthBackdrop. */
export function RegisterShell({ wordmark, children }) {
  return (
    <div className={styles.page}>
      <AuthBackdrop />
      <aside className={styles.aside} aria-label="Why join Campus Pod">
        <div className={styles.asideTop}>
          <Link href="/" className={styles.brand} aria-label={`${wordmark} home`}>
            <LogoMark size={30} />
            <span className={styles.brandWord}>{wordmark}</span>
          </Link>
        </div>

        <div className={styles.asideBody}>
          <span className={styles.bar} aria-hidden="true" />
          <p className={styles.eyebrow}>BUILT FOR STUDENT AMBITION</p>
          <p className={styles.heroTitle}>
            Your campus.
            <br />
            Your potential.
            <br />
            <span className={styles.accent}>Your next move.</span>
          </p>
          <p className={styles.heroLead}>
            Connect with builders, sharpen your skills and turn ambition into opportunities.
          </p>
          <ul className={styles.checks}>
            {HIGHLIGHTS.map((item) => (
              <CheckItem key={item} text={item} />
            ))}
          </ul>
        </div>

        <p className={styles.asideFoot}>Learn. Collaborate. Compete. Grow.</p>
      </aside>

      <div className={styles.rightCol}>
        <header className={styles.topBar}>
          <ThemeToggle className={styles.themeBtn} />
          <Link href="/" className={styles.back}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to home
          </Link>
        </header>

        <main id="main" className={styles.main}>
          <div className={styles.contentWrap}>
            <div className={styles.headBlock}>
              <p className={styles.kicker}>GET STARTED</p>
              <h1 id="register-title" className={styles.heading}>
                Create your account.
              </h1>
              <p className={styles.subheading}>Your student journey starts here.</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
