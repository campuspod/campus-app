"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { HACKATHON_LIMITS as HL, totalMax } from "@/lib/shared/hackathon-options";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./judge.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

/** S19 scorecard for one submission. Submitted evaluations are read-only. */
export function Scorecard({ item }) {
  const router = useRouter();
  const uid = useId();
  const locked = item.evaluation?.status === "submitted";
  const [scores, setScores] = useState(() =>
    Object.fromEntries(item.criteria.map((c) => [c.id, item.evaluation?.scores?.[c.id] ?? ""])),
  );
  const [feedback, setFeedback] = useState(item.evaluation?.feedback || "");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(null);

  const total = item.criteria.reduce((n, c) => n + (Number(scores[c.id]) || 0), 0);

  async function save(submit) {
    setAlert(null);
    const errs = {};
    const payload = {};
    for (const c of item.criteria) {
      const raw = scores[c.id];
      if (raw === "" || raw === null) {
        if (submit) errs[c.id] = "Required";
        continue;
      }
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0 || n > c.max) errs[c.id] = `0–${c.max}`;
      else payload[c.id] = n;
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      setAlert({ tone: "error", message: submit ? "Score every criterion before submitting." : "Fix the highlighted scores." });
      return;
    }
    if (submit && !(await confirmDialog({ title: "Submit this evaluation?", message: "You won't be able to change it afterwards.", confirmLabel: "Submit evaluation" }))) return;
    setBusy(submit ? "submit" : "draft");
    const res = await postJson("/api/judge/evaluations", { submissionId: item.submissionId, scores: payload, feedback: feedback.trim(), submit });
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setAlert({ tone: "info", message: submit ? "Evaluation submitted." : "Draft saved." });
    router.refresh();
  }

  return (
    <section className={styles.detail} aria-labelledby={`${uid}-team`}>
      <div className={styles.detailHead}>
        <span className={styles.bigIcon}>
          <Icon name="code" size={32} />
        </span>
        <div>
          <h2 id={`${uid}-team`} className={styles.team}>
            {item.teamName}
          </h2>
          <p className={styles.muted}>{item.roundName}</p>
          <p className={styles.links}>
            {item.deckLink ? (
              <a href={item.deckLink} target="_blank" rel="noopener noreferrer nofollow">
                <Icon name="doc" size={18} /> Open pitch deck <Icon name="external" size={16} />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : null}
            {item.demoLink ? (
              <a href={item.demoLink} target="_blank" rel="noopener noreferrer nofollow">
                <Icon name="laptop" size={18} /> Watch demo <Icon name="external" size={16} />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : null}
          </p>
          {item.notes ? <p className={styles.notes}>{item.notes}</p> : null}
        </div>
      </div>

      <h3 className={styles.subTitle}>Scorecard</h3>
      <div className={styles.scorecard}>
        {item.criteria.map((c) => {
          const id = `${uid}-${c.id}`;
          return (
            <div key={c.id} className={styles.scoreRow}>
              <label htmlFor={id} className={styles.critName}>
                {c.name}
              </label>
              <span className={styles.scoreInput}>
                <input
                  id={id}
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={c.max}
                  step={1}
                  value={scores[c.id]}
                  onChange={(e) => setScores((s) => ({ ...s, [c.id]: e.target.value }))}
                  readOnly={locked}
                  aria-invalid={errors[c.id] ? "true" : undefined}
                  aria-describedby={`${id}-max`}
                />
                <span id={`${id}-max`} className={styles.max}>
                  / {c.max}
                </span>
              </span>
              {errors[c.id] ? <span className="field-error">{errors[c.id]}</span> : null}
            </div>
          );
        })}
        <div className={styles.total} aria-live="polite">
          <span>Total</span>
          <strong>
            {total} / {totalMax(item.criteria)}
          </strong>
        </div>
      </div>

      <div className="field">
        <label className={styles.subTitle} htmlFor={`${uid}-fb`}>
          Feedback
        </label>
        <textarea id={`${uid}-fb`} className="input" rows={3} maxLength={HL.feedback[1]} value={feedback} onChange={(e) => setFeedback(e.target.value)} readOnly={locked} placeholder="Shared with the team without your name" />
      </div>
      <FormAlert alert={alert} />
      {locked ? (
        <p className={styles.lockedNote}>
          <Icon name="check" size={18} /> Submitted. Evaluations can't be changed after submission.
        </p>
      ) : (
        <div className={styles.buttons}>
          <button type="button" className="btn btn-outline" onClick={() => save(false)} disabled={Boolean(busy)}>
            {busy === "draft" ? "Saving…" : "Save draft"}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => save(true)} disabled={Boolean(busy)}>
            {busy === "submit" ? "Submitting…" : "Submit evaluation"}
          </button>
        </div>
      )}
    </section>
  );
}
