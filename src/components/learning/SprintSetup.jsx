"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { SPRINT_BUDGETS, SPRINT_ROLES } from "@/lib/shared/sprint-config";
import { skillByKey } from "@/lib/shared/skills";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import { WizardSteps } from "./WizardSteps";
import styles from "./learning.module.scss";

const STATUS_TEXT = { not_found: "Not in your résumé", needs_evidence: "Mentioned, not proven", unchecked: "Not checked yet" };

/** Sprint setup, one step at a time: role → daily time + basis → skills, then Start sprint. */
export function SprintSetup({ analyses }) {
  const router = useRouter();
  const uid = useId();
  const [roleKey, setRoleKey] = useState(SPRINT_ROLES[0].key);
  const [budget, setBudget] = useState(20);
  const [analysisId, setAnalysisId] = useState("");
  const [knows, setKnows] = useState({});
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [step, setStep] = useState(1);
  const headRef = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) headRef.current?.focus();
    moved.current = true;
  }, [step]);
  const role = SPRINT_ROLES.find((r) => r.key === roleKey);
  const analysis = analyses.find((a) => a.id === analysisId) || null;

  // Skills the résumé doesn't prove are prompts to check; with no analysis, none are checked yet.
  const toCheck = useMemo(
    () =>
      role.skills
        .map((s) => ({ key: s.key, label: skillByKey(s.key)?.label || s.key, level: s.level, status: analysis ? analysis.findings[s.key] || "unchecked" : "unchecked" }))
        .filter((s) => s.status !== "evidenced"),
    [role, analysis],
  );

  async function start(e) {
    e.preventDefault();
    if (busy) return;
    if (step < 3) {
      setStep((n) => n + 1); // Enter on steps 1–2 means Next
      return;
    }
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/learning/sprint", {
      action: "start",
      roleKey,
      budget,
      ...(analysisId ? { analysisId } : {}),
      knows: toCheck.filter((s) => knows[s.key]).map((s) => s.key),
    });
    if (!res.ok) {
      setBusy(false);
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    router.push(res.data.next);
    router.refresh();
  }

  return (
    <form className={styles.sprintSetup} onSubmit={start} aria-labelledby={`${uid}-title`}>
      <div className={styles.sprintHead}>
        <h2 id={`${uid}-title`} className={styles.sprintTitle}>
          <Icon name="rocket" size={24} /> 7-day Placement Sprint
        </h2>
        <p className={styles.note}>One short task a day for six days, then one piece of work you can show in an interview. No résumé needed to start.</p>
      </div>
      <WizardSteps steps={["Role", "Your plan", "Skills & start"]} current={step} onGo={busy ? undefined : setStep} label="Sprint setup steps" />

      {step === 1 ? (
      <>
      <h3 className={styles.wizHeading} ref={headRef} tabIndex={-1}>Which role are you preparing for?</h3>
      <fieldset className={styles.segField}>
        <legend className="visually-hidden">Target role</legend>
        <div className={styles.roleCards}>
          {SPRINT_ROLES.map((r) => (
            <label key={r.key} className={styles.roleCard} data-checked={roleKey === r.key || undefined}>
              <input type="radio" name={`${uid}-role`} value={r.key} checked={roleKey === r.key} onChange={() => setRoleKey(r.key)} className="visually-hidden" />
              <strong>{r.label}</strong>
              <small>{r.skills.slice(0, 4).map((s) => skillByKey(s.key)?.label || s.key).join(" · ")}</small>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.wizNav}>
        <span />
        <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
          Next: your plan <Icon name="arrow" size={18} />
        </button>
      </div>
      </>
      ) : null}

      {step === 2 ? (
      <>
      <h3 className={styles.wizHeading} ref={headRef} tabIndex={-1}>How much time, and based on what?</h3>
      <fieldset className={styles.segField}>
        <legend className="label">Time each day</legend>
        <div className={styles.segmented}>
          {SPRINT_BUDGETS.map((b) => (
            <label key={b} className={styles.segOption} data-checked={budget === b || undefined}>
              <input type="radio" name={`${uid}-budget`} value={b} checked={budget === b} onChange={() => setBudget(b)} className="visually-hidden" />
              {b} min
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label className="label" htmlFor={`${uid}-analysis`}>
          Use a résumé analysis <span className={styles.optional}>(optional)</span>
        </label>
        <select id={`${uid}-analysis`} className="input" value={analysisId} onChange={(e) => setAnalysisId(e.target.value)}>
          <option value="">No — use the role template</option>
          {analyses.map((a) => (
            <option key={a.id} value={a.id}>
              {a.role} · {a.opportunity === "job" ? "Job" : "Internship"} · {a.createdAt.slice(0, 10)}
            </option>
          ))}
        </select>
        <p className={styles.source}>
          <Icon name="doc" size={16} /> Based on: {analysis ? `your résumé analysis for ${analysis.role} — skills it couldn't find come first.` : `role template: ${role.template.label}, with ${role.label} skills.`}
          {!analyses.length ? " Analyze a résumé above any time to personalise the order." : ""}
        </p>
      </div>
      <div className={styles.wizNav}>
        <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={() => setStep(3)}>
          Next: skills <Icon name="arrow" size={18} />
        </button>
      </div>
      </>
      ) : null}

      {step === 3 ? (
      <>
      <h3 className={styles.wizHeading} ref={headRef} tabIndex={-1}>Which of these do you already know?</h3>
      <fieldset className={styles.skillCheck}>
        <legend className="visually-hidden">Check these skills</legend>
        <p className={styles.note}>{analysis ? "Your résumé doesn't prove these yet." : "Without a résumé, every skill starts unchecked."} Choose “I already know this” to show it with a link or a short note instead of practising.</p>
        <ul>
          {toCheck.map((s) => (
            <li key={s.key} className={styles.skillRow}>
              <span>
                <strong>{s.label}</strong> <small>{s.level} · {STATUS_TEXT[s.status]}</small>
              </span>
              <span className={styles.segmented} role="radiogroup" aria-label={`${s.label}: practise or already know`}>
                <label className={styles.segOption} data-checked={!knows[s.key] || undefined}>
                  <input type="radio" name={`${uid}-k-${s.key}`} checked={!knows[s.key]} onChange={() => setKnows((k) => ({ ...k, [s.key]: false }))} className="visually-hidden" />
                  Practise this
                </label>
                <label className={styles.segOption} data-checked={knows[s.key] || undefined}>
                  <input type="radio" name={`${uid}-k-${s.key}`} checked={Boolean(knows[s.key])} onChange={() => setKnows((k) => ({ ...k, [s.key]: true }))} className="visually-hidden" />
                  I already know this
                </label>
              </span>
            </li>
          ))}
        </ul>
      </fieldset>

      <FormAlert alert={alert} />
      <div className={styles.actions}>
        <button type="button" className="btn btn-ghost" onClick={() => setStep(2)} disabled={busy}>
          Back
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Building your plan…" : "Start sprint"} <Icon name="arrow" size={20} />
        </button>
        <span className={styles.live}>Opens your first task straight away.</span>
      </div>
      </>
      ) : null}
    </form>
  );
}
