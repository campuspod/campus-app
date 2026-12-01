"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { FormAlert } from "@/components/auth/fields";
import styles from "./CollegeDecision.module.scss";

/** Approve (with editable display name) or reject (optional reason) one pending request. */
export function CollegeDecision({ id, name, domain }) {
  const router = useRouter();
  const uid = useId();
  const [mode, setMode] = useState(null); // null | "approve" | "reject"
  const [displayName, setDisplayName] = useState(name);
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  function reset() {
    setMode(null);
    setAlert(null);
    setFieldError("");
  }

  async function submit(event) {
    event.preventDefault();
    setAlert(null);
    setFieldError("");
    let body;
    if (mode === "approve") {
      const err = rules.collegeName(displayName);
      if (err) {
        setFieldError(err);
        return;
      }
      body = { decision: "approve", name: displayName };
    } else {
      if (reason.length > 300) {
        setFieldError("Keep the reason under 300 characters.");
        return;
      }
      body = { decision: "reject", ...(reason.trim() ? { reason: reason.trim() } : {}) };
    }
    setBusy(true);
    const res = await postJson(`/api/admin/college-requests/${id}`, body);
    setBusy(false);
    if (res.ok) {
      router.refresh();
      return;
    }
    if (res.fields) setFieldError(res.fields.name || res.fields.reason || "");
    setAlert({ tone: res.tone, message: res.message });
  }

  if (!mode) {
    return (
      <div className={styles.buttons}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setMode("approve")}>
          Approve college
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setMode("reject")}>
          Reject
        </button>
      </div>
    );
  }

  const inputId = `${uid}-input`;
  const errorId = `${uid}-error`;
  const hintId = `${uid}-hint`;
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {mode === "approve" ? (
        <div className="field">
          <label className="label" htmlFor={inputId}>
            College name shown to students
          </label>
          <input
            id={inputId}
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={160}
            aria-invalid={fieldError ? "true" : undefined}
            aria-describedby={fieldError ? `${errorId} ${hintId}` : hintId}
          />
          <p id={hintId} className="field-hint">
            Students with an <strong>@{domain}</strong> email will be able to register.
          </p>
        </div>
      ) : (
        <div className="field">
          <label className="label" htmlFor={inputId}>
            Reason (optional)
          </label>
          <textarea
            id={inputId}
            className="input"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={300}
            aria-invalid={fieldError ? "true" : undefined}
            aria-describedby={fieldError ? errorId : undefined}
          />
        </div>
      )}
      {fieldError ? (
        <p id={errorId} className="field-error">
          {fieldError}
        </p>
      ) : null}
      <FormAlert alert={alert} />
      <div className={styles.buttons}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Saving…" : mode === "approve" ? "Confirm approval" : "Confirm rejection"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={reset}>
          Cancel
        </button>
      </div>
    </form>
  );
}
