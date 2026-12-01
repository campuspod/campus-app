"use client";

import { useEffect, useId, useRef, useState } from "react";
import { settleDialog, subscribeDialogs } from "@/lib/client/dialog";
import styles from "./DialogHost.module.scss";

/**
 * Renders the in-app popup for confirmDialog / alertDialog / promptDialog.
 * Uses the native <dialog> modal: focus stays inside, Escape cancels, the page
 * behind is inert, and focus returns to where it was when the popup closes.
 */
export function DialogHost() {
  const uid = useId();
  const ref = useRef(null);
  const inputRef = useRef(null);
  const cancelRef = useRef(null);
  const okRef = useRef(null);
  const returnTo = useRef(null);
  const [req, setReq] = useState(null);
  const [value, setValue] = useState("");

  useEffect(() => subscribeDialogs(setReq), []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (req) {
      returnTo.current = document.activeElement;
      setValue(req.defaultValue || "");
      if (!el.open) el.showModal();
      // Safer default focus: Cancel for destructive confirms, the field for prompts.
      requestAnimationFrame(() => (req.kind === "prompt" ? inputRef.current : req.tone === "danger" && cancelRef.current ? cancelRef.current : okRef.current)?.focus());
    } else if (el.open) {
      el.close();
    }
  }, [req]);

  function finish(result) {
    const back = returnTo.current;
    settleDialog(result);
    if (back && typeof back.focus === "function" && document.contains(back)) requestAnimationFrame(() => back.focus());
  }

  const cancelValue = req?.kind === "prompt" ? null : req?.kind === "alert" ? undefined : false;

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={`${uid}-t`}
      aria-describedby={req?.message ? `${uid}-m` : undefined}
      onCancel={(e) => {
        e.preventDefault(); // Escape
        finish(cancelValue);
      }}
      onClick={(e) => {
        if (e.target === ref.current) finish(cancelValue); // backdrop click
      }}
    >
      {req ? (
        <form
          method="dialog"
          className={styles.body}
          data-tone={req.tone}
          onSubmit={(e) => {
            e.preventDefault();
            finish(req.kind === "prompt" ? value.trim() : req.kind === "alert" ? undefined : true);
          }}
        >
          <h2 id={`${uid}-t`} className={styles.title}>
            {req.title}
          </h2>
          {req.message ? (
            <p id={`${uid}-m`} className={styles.message}>
              {req.message}
            </p>
          ) : null}
          {req.kind === "prompt" ? (
            <div className="field">
              <label className="label" htmlFor={`${uid}-i`}>
                {req.label}
              </label>
              <textarea ref={inputRef} id={`${uid}-i`} className="input" rows={3} maxLength={req.maxLength} value={value} onChange={(e) => setValue(e.target.value)} />
            </div>
          ) : null}
          <div className={styles.actions}>
            {req.kind !== "alert" ? (
              <button ref={cancelRef} type="button" className="btn btn-outline" onClick={() => finish(cancelValue)}>
                {req.cancelLabel}
              </button>
            ) : null}
            <button ref={okRef} type="submit" className={`btn ${req.tone === "danger" ? styles.danger : "btn-primary"}`}>
              {req.confirmLabel}
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
