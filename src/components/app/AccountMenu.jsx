"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "./Avatar";
import styles from "./AppShell.module.scss";
import { alertDialog } from "@/lib/client/dialog";

export function AccountMenu({ user, isAdmin, isFaculty }) {
  const ref = useRef(null);
  const path = usePathname();

  useEffect(() => {
    if (ref.current) ref.current.open = false; // close after navigation
  }, [path]);

  useEffect(() => {
    function onDoc(e) {
      if (ref.current?.open && !ref.current.contains(e.target)) ref.current.open = false;
    }
    function onKey(e) {
      if (e.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  async function signOut() {
    const res = await postJson("/api/account/logout", {});
    if (res.ok) window.location.assign("/");
    else await alertDialog({ title: "Couldn't sign out", message: res.message });
  }

  return (
    <details ref={ref} className={styles.menu}>
      {/* BUG-E2E-A11Y-01: name via visible-to-AT text instead of aria-label, so the accessible name doesn't contradict the visible initials (WCAG 2.5.3). */}
      <summary className={styles.menuButton}>
        <span className="visually-hidden">Account menu</span>
        <Avatar name={user.name || user.email} image={user.image} size={40} />
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </summary>
      <div className={styles.menuPanel}>
        <p className={styles.menuName}>{user.name || "Your account"}</p>
        <p className={styles.menuEmail}>{user.email}</p>
        <Link href="/profile" className={styles.menuItem}><Icon name="user" size={18} /> My profile</Link>
        <Link href={isAdmin ? "/admin/profile" : "/profile/setup"} className={styles.menuItem}><Icon name="doc" size={18} /> Edit profile</Link>
        <Link href="/connections" className={styles.menuItem}><Icon name="people" size={18} /> Connections</Link>
        <Link href="/settings/data" className={styles.menuItem}><Icon name="lock" size={18} /> Your data</Link>
        {isAdmin ? <Link href="/admin" className={styles.menuItem}><Icon name="shield" size={18} /> Admin dashboard</Link> : null}
        {isFaculty ? <Link href="/college" className={styles.menuItem}><Icon name="bank" size={18} /> College dashboard</Link> : null}
        <button type="button" className={styles.menuItem} onClick={signOut}><Icon name="logout" size={18} /> Sign out</button>
      </div>
    </details>
  );
}
