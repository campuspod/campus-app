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
