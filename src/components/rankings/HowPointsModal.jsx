"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/admin/icons";
import styles from "./rankings-view.module.scss";

/** Trigger button + accessible modal <dialog> explaining how ranking points are scored. */
export function HowPointsModal({ quizPoints, dsaPoints }) {
  const uid = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const returnTo = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      returnTo.current = document.activeElement;
      if (!el.open) el.showModal();
      requestAnimationFrame(() => closeRef.current?.focus());
    } else if (el.open) {
      el.close();
      const back = returnTo.current;
      if (back && typeof back.focus === "function" && document.contains(back)) {
        requestAnimationFrame(() => back.focus());
      }
    }
  }, [open]);

  return (
    <>
      <button type="button" className={styles.howBtn} onClick={() => setOpen(true)}>
        <Icon name="info" size={15} />
        How points work
      </button>

      <dialog
        ref={dialogRef}
        className={styles.modalDialog}
        aria-labelledby={`${uid}-title`}
        aria-describedby={`${uid}-desc`}
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(false);
        }}
      >
        <div className={styles.modalBody}>
          <div className={styles.modalHead}>
            <div className={styles.modalTitleWrap}>
              <span className={styles.iconBadge}>
                <Icon name="layers" size={18} />
              </span>
              <div>
                <h2 id={`${uid}-title`} className={styles.cardTitle}>
                  How Points Work
                </h2>
                <p id={`${uid}-desc`} className={styles.modalSub}>
                  Monthly standings update live in India time (IST).
                </p>
              </div>
            </div>
            <button
              ref={closeRef}
              type="button"
              className={styles.modalClose}
              aria-label="Close How Points Work"
              onClick={() => setOpen(false)}
            >
              <Icon name="x" size={16} />
            </button>
          </div>

          <ul className={styles.howList}>
            <li className={styles.howItem}>
              <span className={styles.howIcon}>
                <Icon name="check" size={15} />
              </span>
              <div>
                <strong className={styles.howTitle}>Quizzes</strong>
                <p className={styles.howBody}>{quizPoints} points per correct answer in a submitted attempt.</p>
              </div>
            </li>
            <li className={styles.howItem}>
              <span className={styles.howIcon}>
                <Icon name="code" size={15} />
              </span>
              <div>
                <strong className={styles.howTitle}>Company DSA</strong>
                <p className={styles.howBody}>
                  Your first accepted submission earns Easy {dsaPoints.easy} · Medium {dsaPoints.medium} · Hard {dsaPoints.hard}.
                </p>
              </div>
            </li>
            <li className={styles.howItem}>
              <span className={styles.howIcon}>
                <Icon name="bars" size={15} />
              </span>
              <div>
                <strong className={styles.howTitle}>Monthly Ranking</strong>
                <p className={styles.howBody}>
                  Points count in the month (India time) they&apos;re earned. Only verified college students are ranked. Equal totals share a rank.
                </p>
              </div>
            </li>
          </ul>

          <div className={styles.modalFoot}>
            <button type="button" className={styles.modalDoneBtn} onClick={() => setOpen(false)}>
              Got it
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
