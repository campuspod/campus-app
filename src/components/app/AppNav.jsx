"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/admin/icons";
import { STUDENT_NAV } from "@/lib/shared/nav";
import styles from "./AppShell.module.scss";

/** S02 section nav. Sections not built yet are visible but not links. */
const ITEMS = STUDENT_NAV;

export function AppNav({ hiddenHrefs = [] }) {
  const path = usePathname();
  const navRef = useRef(null);

  // On narrow screens the nav is a horizontal strip; keep the active section in view
  // (scrolls the strip only, never the page).
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector('[aria-current="page"]');
    if (!active) return;
    let el = active.parentElement;
    const scrolls = (n) => n.scrollWidth > n.clientWidth && /auto|scroll/.test(getComputedStyle(n).overflowX);
    while (el && el !== document.body && !scrolls(el)) el = el.parentElement;
    if (!el || el === document.body) return;
    const a = active.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (a.left < box.left || a.right > box.right) {
      el.scrollLeft += a.left - box.left - (box.width - a.width) / 2;
    }
  }, [path]);

  return (
    <nav ref={navRef} className={styles.nav} aria-label="Sections">
      <ul>
        {ITEMS.filter((item) => !hiddenHrefs.includes(item.href)).map((item) =>
          item.href ? (
            <li key={item.label}>
              <Link className={styles.navItem} href={item.href} aria-current={path === item.href || path.startsWith(`${item.href}/`) ? "page" : undefined}>
                <span className={styles.navIcon} data-accent={item.accent}>
                  <Icon name={item.icon} size={18} />
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          ) : (
            <li key={item.label}>
              <span className={styles.navItem} aria-disabled="true">
                <span className={styles.navIcon}>
                  <Icon name={item.icon} size={18} />
                </span>
                <span>{item.label}</span>
                <span className={styles.later}>Later</span>
              </span>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
