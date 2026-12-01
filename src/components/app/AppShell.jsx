import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { Icon } from "@/components/admin/icons";
import { AppNav } from "./AppNav";
import { AccountMenu } from "./AccountMenu";
import { Avatar } from "./Avatar";
import { AppHeaderTheme } from "./AppHeaderTheme";
import { HeaderSearch } from "./HeaderSearch";
import styles from "./AppShell.module.scss";

/** S02 shell: brand, member search (right-corner icon that opens), notifications, theme toggle (/home), account menu, section nav. */
export function AppShell({ brand, user, isAdmin, isFaculty = false, unread = 0, hiddenHrefs = [], children }) {
  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <Link href="/home" className={styles.brand} aria-label={`${brand.wordmark} home`}>
          <LogoMark size={28} />
          <span className={styles.brandWord}>{brand.wordmark}</span>
        </Link>
        <div className={styles.actions}>
          <HeaderSearch />
          <AppHeaderTheme className={styles.themeBtn} />
          <Link href="/notifications" className={styles.bell} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
            <Icon name="bell" size={20} />
            {unread ? <span className={styles.badge}>{unread > 99 ? "99+" : unread}</span> : null}
          </Link>
          <AccountMenu user={user} isAdmin={isAdmin} isFaculty={isFaculty} />
        </div>
      </header>
      <div className={styles.body}>
        <aside className={styles.side}>
          <AppNav hiddenHrefs={hiddenHrefs} />
          <Link href="/profile" className={styles.sideProfile}>
            <Avatar name={user.name || user.email} image={user.image} size={36} />
            <span className={styles.sideProfileCopy}>
              <strong>My profile</strong>
              <span>View account</span>
            </span>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
              <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
