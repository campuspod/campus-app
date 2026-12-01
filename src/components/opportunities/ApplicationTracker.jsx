"use client";

import { useId, useState } from "react";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { formatDateTime } from "@/lib/shared/format";
import { APPLICATION_STAGES, nextStage, stageChangeNeedsReason } from "@/lib/shared/opportunity-options";
import styles from "./opportunities.module.scss";

const label = (v) => APPLICATION_STAGES.find((s) => s.value === v)?.label || v;

const VERIFY_TEXT = { requested: "Verification requested", verified: "Verified by placement office", declined: "Not verified" };

/** F26: self-reported application stage with append-only history; F28 adds the verification request. */
export function ApplicationTracker({ opportunityId, initial, canVerify = false }) {
  const uid = useId();
  const [app, setApp] = useState(initial);
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const from = app?.stage || null;
  const next = nextStage(from);
  const needsReason = target ? stageChangeNeedsReason(from, target) : false;

  async function move(stage, why = "") {
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/opportunities", { action: "track", opportunityId, stage, reason: why });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setApp(res.data.application);
    setTarget("");
    setReason("");
  }

  async function requestVerify() {
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/opportunities", { action: "request_verification", opportunityId });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setApp(res.data.application);
  }

  function submitOther(e) {
    e.preventDefault();
    if (!target) return setAlert({ tone: "error", message: "Choose a stage." });
    if (needsReason && reason.trim().length < 3) return setAlert({ tone: "error", message: "Add a short reason for this change." });
    move(target, reason);
  }

  return (
    <section className={styles.tracker} aria-labelledby={`${uid}-t`}>
      <h2 id={`${uid}-t`} className={styles.trackerTitle}>
        Track your application
      </h2>
      {app ? (
        <p className={styles.stageLine} aria-live="polite">
          Stage: <strong>{app.stageLabel}</strong> <span className={styles.selfReported}>{VERIFY_TEXT[app.verification?.status] || "Self-reported"}</span>
        </p>
      ) : (
        <p className={styles.sourceNote}>Not tracked yet. Only you see your tracking; your college sees only anonymous counts (fewer than 10 are hidden).</p>
      )}
      {app?.verification?.status === "declined" && app.verification.note ? <p className={styles.sourceNote}>Placement office note: {app.verification.note}</p> : null}
      {canVerify && app?.canRequest ? (
        <button type="button" className="btn btn-ghost btn-block" onClick={requestVerify} disabled={busy}>
          Ask my placement office to verify
        </button>
      ) : null}
      {next ? (
        <button type="button" className="btn btn-outline btn-block" onClick={() => move(next)} disabled={busy}>
          Mark as {label(next)}
        </button>
      ) : null}
      <details className={styles.otherStage}>
        <summary>Other change</summary>
        <form onSubmit={submitOther} className={styles.otherForm} noValidate>
          <label className="label" htmlFor={`${uid}-stage`}>
            New stage
          </label>
          <select id={`${uid}-stage`} className="input" value={target} onChange={(e) => setTarget(e.target.value)} disabled={busy}>
            <option value="">Choose a stage</option>
            {APPLICATION_STAGES.filter((s) => s.value !== from).map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {needsReason ? (
            <>
              <label className="label" htmlFor={`${uid}-why`}>
                Reason
              </label>
              <input id={`${uid}-why`} className="input" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Skipped the online test" disabled={busy} />
            </>
          ) : null}
          <button type="submit" className="btn btn-ghost" disabled={busy}>
            Save change
          </button>
        </form>
      </details>
      <FormAlert alert={alert} />
      {app?.history?.length ? (
        <ol className={styles.history} aria-label="Stage history">
          {[...app.history].reverse().map((h, i) => (
            <li key={`${h.at}-${i}`}>
              {h.from ? `${label(h.from)} → ` : ""}
              {label(h.to)} · {formatDateTime(h.at)}
              {h.reason ? ` · “${h.reason}”` : ""}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
