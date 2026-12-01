"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/admin/icons";
import styles from "./AppShell.module.scss";

/**
 * Top-bar member search as a right-corner icon (owner request 2026-11-30).
 * Clicking the icon slides the search bar open to the left; Escape, the close
 * button, clicking outside or navigating closes it. Submits to /students.
 */
export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const triggerRef = useRef(null);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    function onDoc(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target) && !inputRef.current?.value) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={styles.headerSearch} data-open={open || undefined}>
      <form className={styles.headerSearchForm} action="/students" role="search" aria-hidden={!open} inert={!open ? true : undefined}>
        <input type="hidden" name="scope" value="all" />
        <label htmlFor="member-search" className="visually-hidden">
          Search students
        </label>
        <Icon name="search" size={17} className={styles.searchIcon} />
        <input
          ref={inputRef}
          id="member-search"
          name="q"
          type="search"
          className={styles.searchInput}
          placeholder="Search students by name or skill"
          minLength={2}
          maxLength={60}
          autoComplete="off"
          tabIndex={open ? 0 : -1}
        />
      </form>
      <button
        ref={triggerRef}
        type="button"
        className={styles.searchToggle}
        aria-expanded={open}
        aria-controls="member-search"
        aria-label={open ? "Close search" : "Search students"}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        ) : (
          <Icon name="search" size={20} />
        )}
      </button>
    </div>
  );
}
