"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import styles from "./AdminShell.module.scss";

/** Sections not built yet stay visible but are not links (no dead ends). */
export const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: "home", exact: true },
  { href: "/admin/profile", label: "My profile", icon: "user" },
  { href: "/admin/content", label: "Site content", icon: "doc" },
  { href: "/admin/announcements", label: "Announcements", icon: "flag" },
  { href: "/admin/placements", label: "Sponsored placements", icon: "megaphone" },
  { href: "/admin/opportunities", label: "Opportunities", icon: "briefcase" },
  { href: "/admin/interview", label: "Interview questions", icon: "chat" },
  { href: "/admin/quizzes", label: "Quiz library", icon: "layers" },
  { href: "/admin/dsa", label: "DSA library", icon: "code" },
  { href: "/admin/rewards", label: "Monthly rewards", icon: "gift" },
  { href: "/admin/moderation", label: "Moderation", icon: "shield" },
  { href: "/admin/colleges", label: "College approvals", icon: "bank" },
  { href: "/admin/roles", label: "Organizers & faculty", icon: "people" },
  { href: "/admin/features", label: "Feature flags", icon: "grid" },
  { href: "/admin/audit", label: "Audit log", icon: "doc" },
  { href: "/admin/privacy", label: "Privacy requests", icon: "lock" },
];

/** Section nav for admin / organizer / judge shells. `items` must be serialisable. */
export function AdminNav({ items = ADMIN_NAV, label = "Admin sections" }) {
  const path = usePathname();
  return (
    <nav className={styles.nav} aria-label={label}>
      <ul>
        {items.map((item) => {
          if (!item.href) {
            return (
              <li key={item.label}>
                <span className={styles.navItem} aria-disabled="true">
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  <span className={styles.later}>Later</span>
                </span>
              </li>
            );
          }
          const active = item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link className={styles.navItem} href={item.href} aria-current={active ? "page" : undefined}>
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
