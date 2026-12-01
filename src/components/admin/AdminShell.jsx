import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { AdminNav } from "./AdminNav";
import { SignOutButton } from "./SignOutButton";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import styles from "./AdminShell.module.scss";

/**
 * S17/S18/S19 shell: brand top bar, role badge, account, left section nav.
 * Admin by default; organizer and judge pass their own label, home and nav.
 */
export function AdminShell({ brand, user, children, roleLabel = "Platform admin", home = "/admin", nav, navLabel, badge = false }) {
  const display = user.name?.trim() || user.email;
  return (
    <div className={styles.shell} data-shell-theme="true">
      <header className={styles.top}>
        <Logo wordmark={brand.wordmark} href={home} />
        <div className={styles.account}>
          <span className={badge ? styles.badge : styles.role}>{roleLabel}</span>
          <a href="/" target="_blank" rel="noopener" className={styles.siteLink}>
            View website
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="visually-hidden"> (opens the public site in a new tab)</span>
          </a>
          {badge ? (
            <Link href="/home" className={styles.memberLink}>
              Student view
            </Link>
          ) : null}
          <span className={styles.avatar} aria-hidden="true">
            {display.slice(0, 1).toUpperCase()}
          </span>
          <span className={styles.who} title={user.email}>
            {display}
          </span>
          <ThemeToggle className={styles.themeBtn} />
          <SignOutButton />
        </div>
      </header>
      <div className={styles.body}>
        <aside className={styles.side}>
          <AdminNav items={nav} label={navLabel} />
        </aside>
        <main id="main" className={styles.main}>
          {children}
        </main>
      </div>
    </div>
  );
}
