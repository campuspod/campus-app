import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import { SocialLinks } from "@/components/public/SocialLinks";
import styles from "./PublicChrome.module.scss";

/**
 * Public header. `tone="overlay"` (landing page) sits transparently on the dark hero:
 * the owner's logo (recoloured orange, 2026-11-30), centred links (Features jumps to a section of this page; Explore, Community and About are their own pages) with an orange
 * underline on the current one, and Log in / Get Started on the right.
 */
export function PublicHeader({ wordmark, tone, current = "home" }) {
  if (tone === "overlay") {
    return (
      <header className={styles.header} data-tone="overlay">
        <div className={styles.bar}>
          <Logo wordmark={wordmark} />
          <nav aria-label="Main" className={styles.centerNav}>
            <Link className={styles.link} href="/" aria-current={current === "home" ? "page" : undefined}>
              Home
            </Link>
            <a className={styles.link} href="/#features">
              Features
            </a>
            <Link className={styles.link} href="/explore" aria-current={current === "explore" ? "page" : undefined}>
              Explore
            </Link>
            <Link className={styles.link} href="/community" aria-current={current === "community" ? "page" : undefined}>
              Community
            </Link>
            <Link className={styles.link} href="/about" aria-current={current === "about" ? "page" : undefined}>
              About
            </Link>
          </nav>
          <div className={styles.actions}>
            {["home", "explore", "community", "about", "faq", "terms", "privacy"].includes(current) ? <ThemeToggle className={styles.themeBtn} /> : null}
            <Link className={styles.loginBtn} href="/login">
              Log In
            </Link>
            <Link className={styles.startBtn} href="/register">
              Get Started
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </header>
    );
  }
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Logo wordmark={wordmark} />
        <nav aria-label="Main" className={styles.nav}>
          <Link className={styles.link} href="/explore">
            Explore
          </Link>
          <Link className={styles.link} href="/login">
            Log in
          </Link>
          <Link className={`btn btn-primary btn-sm ${styles.cta}`} href="/register">
            Register
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter({ wordmark }) {
  return (
    <footer className={styles.footer} data-shell-theme="true">
      <div className={styles.bar}>
        <Logo wordmark={wordmark} size="sm" />
        <nav aria-label="Footer" className={styles.nav}>
          <Link className={styles.link} href="/explore">
            Explore
          </Link>
          <Link className={styles.link} href="/community">
            Community
          </Link>
          <Link className={styles.link} href="/about">
            About
          </Link>
          <Link className={styles.link} href="/faq">
            FAQ
          </Link>
          <Link className={styles.link} href="/terms">
            Terms
          </Link>
          <Link className={styles.link} href="/privacy">
            Privacy
          </Link>
          <Link className={styles.link} href="/register">
            Register
          </Link>
          <Link className={styles.link} href="/login">
            Log in
          </Link>
          <SocialLinks className={styles.link} />
        </nav>
      </div>
    </footer>
  );
}
