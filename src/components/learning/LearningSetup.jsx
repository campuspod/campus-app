"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { ROLE_SUGGESTIONS } from "@/lib/shared/role-templates";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import { WizardSteps } from "./WizardSteps";
import styles from "./learning.module.scss";

const MAX_MB = 5;
const JD_MIN = 40;

function sizeLabel(bytes) {
  return bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Upload a résumé (multipart). Returns {ok, data|message}. */
async function uploadResume(file) {
  const form = new FormData();
  form.append("file", file);
  let res;
  try {
    res = await fetch("/api/learning/resumes", { method: "POST", body: form, credentials: "same-origin" });
  } catch {
    return { ok: false, message: "You appear to be offline. Check your connection and try again." };
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return { ok: true, data };
  return { ok: false, status: res.status, message: data?.error?.message || "Upload failed. Please try again." };
}

const kindLabel = (r) => (r.source === "built" ? "Built in Campus Pod" : r.type.toUpperCase());

/** One step at a time: the job (role + JD required) → the résumé → check, then Analyze résumé. */
export function LearningSetup({ resumes: initialResumes, prefill }) {
  const router = useRouter();
  const uid = useId();
  const fileRef = useRef(null);
  const [resumes, setResumes] = useState(initialResumes);
  const [resumeId, setResumeId] = useState(prefill?.resumeId && initialResumes.some((r) => r.id === prefill.resumeId) ? prefill.resumeId : initialResumes[0]?.id || "");
  const [opportunity, setOpportunity] = useState(prefill?.opportunity || "internship");
  const [role, setRole] = useState(prefill?.role || "");
  const [jd, setJd] = useState(prefill?.jd || "");
  const [phase, setPhase] = useState("idle"); // idle | uploading | analyzing | failed
  const [failedId, setFailedId] = useState(null);
  const [alert, setAlert] = useState(null);
  const [fileAlert, setFileAlert] = useState(null);
  const [errors, setErrors] = useState({});
  // A rerun (prefill) has everything already, so it opens on the review step.
  const [step, setStep] = useState(prefill ? 3 : 1);
  const headRef = useRef(null);
  const moved = useRef(false);

  // Move focus to the new step's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (moved.current) headRef.current?.focus();
    moved.current = true;
  }, [step]);

  const selected = resumes.find((r) => r.id === resumeId) || null;
  const jdReady = jd.trim().length >= JD_MIN;

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFileAlert(null);
    if (file.size > MAX_MB * 1048576) {
      setFileAlert({ tone: "error", message: `That file is ${sizeLabel(file.size)}. Résumé files must be under ${MAX_MB} MB.` });
      return;
    }
    setPhase("uploading");
    const res = await uploadResume(file);
    setPhase("idle");
    if (!res.ok) {
      // The previously selected résumé stays selected; nothing else is lost.
      setFileAlert({ tone: res.status === 503 ? "info" : "error", message: res.message });
      return;
    }
    setErrors((x) => ({ ...x, resume: undefined }));
    setResumes((list) => [res.data, ...list.filter((r) => r.id !== res.data.id)]);
    setResumeId(res.data.id);
  }

  function jobErrors() {
    const errs = {};
    if (role.trim().length < 2) errs.role = "Enter the role you're targeting, e.g. Backend Developer Intern.";
    if (!jdReady) errs.jd = "Paste the job description. The score is based on its requirements.";
    return errs;
  }

  function next() {
    setAlert(null);
    if (step === 1) {
      const errs = jobErrors();
      setErrors(errs);
      if (Object.keys(errs).length) return;
    }
    if (step === 2 && !resumeId) {
      setErrors({ resume: "Upload or choose a résumé." });
      return;
    }
    setErrors({});
    setStep((n) => Math.min(3, n + 1));
  }

  async function onAnalyze(e) {
    e.preventDefault();
    if (step < 3) {
      next(); // Enter on steps 1–2 means Next, never a half-filled submit
      return;
    }
    setAlert(null);
    const errs = jobErrors();
    if (!resumeId) errs.resume = "Upload or choose a résumé.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStep(errs.role || errs.jd ? 1 : 2);
      return;
    }
    setPhase("analyzing");
    // One requestId per click: repeated clicks/network retries can't create duplicates.
    const res = await postJson("/api/learning/analyses", { resumeId, opportunity, role: role.trim(), jd: jd.trim(), requestId: crypto.randomUUID() });
    if (!res.ok) {
      setPhase("idle");
      if (res.code === "needs_jd" || res.code === "jd_unrecognized") {
        setErrors({ jd: res.message });
        setStep(1);
      } else if (res.fields) {
        setErrors(res.fields);
        setStep(res.fields.resumeId || res.fields.resume ? 2 : 1);
      }
      else setAlert({ tone: res.tone, message: res.message });
      return;
    }
    if (res.data.status === "failed") {
      setPhase("failed");
      setFailedId(res.data.id);
      return;
    }
    router.push(`/learning/${res.data.id}`);
  }

  const busy = phase === "uploading" || phase === "analyzing";
  const jdLines = jd.trim().split(/\n+/).filter(Boolean);

  return (
    <form className={styles.setup} onSubmit={onAnalyze} noValidate aria-busy={busy}>
      <WizardSteps steps={["The job", "Your résumé", "Check & analyze"]} current={step} onGo={busy ? undefined : setStep} label="Résumé analysis steps" />

      {step === 1 ? (
      <section className={styles.step} aria-labelledby={`${uid}-s1`}>
        <h2 id={`${uid}-s1`} className={styles.stepTitle} ref={headRef} tabIndex={-1}>
          <span className={styles.stepNo}>1</span> The job you&apos;re targeting
        </h2>
        <fieldset className={styles.segField}>
          <legend className="label">Opportunity</legend>
          <div className={styles.segmented}>
            {[
              ["internship", "Internship"],
              ["job", "Job"],
            ].map(([v, l]) => (
              <label key={v} className={styles.segOption} data-checked={opportunity === v || undefined}>
                <input type="radio" name={`${uid}-opp`} value={v} checked={opportunity === v} onChange={() => setOpportunity(v)} className="visually-hidden" disabled={busy} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label className="label" htmlFor={`${uid}-role`}>
            Target role
          </label>
          <input id={`${uid}-role`} className="input" list={`${uid}-roles`} value={role} onChange={(e) => setRole(e.target.value)} maxLength={80} placeholder="e.g. Backend Developer Intern" aria-invalid={errors.role ? "true" : undefined} disabled={busy} />
          <datalist id={`${uid}-roles`}>
            {ROLE_SUGGESTIONS.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
          {errors.role ? <p className="field-error">{errors.role}</p> : null}
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-jd`}>
            Job description
          </label>
          <textarea
            id={`${uid}-jd`}
            className="input"
            rows={7}
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            maxLength={15000}
            placeholder="Paste the full post, including the requirements and any 'nice to have' section"
            aria-invalid={errors.jd ? "true" : undefined}
            aria-describedby={`${uid}-jd-hint`}
            disabled={busy}
          />
          <p id={`${uid}-jd-hint`} className="field-hint">
            Required. Your score is measured against this job&apos;s requirements, so keep the same text to compare résumé versions later.
          </p>
          {errors.jd ? <p className="field-error">{errors.jd}</p> : null}
        </div>
        <div className={styles.wizNav}>
          <span />
          <button type="button" className="btn btn-primary" onClick={next}>
            Next: your résumé <Icon name="arrow" size={18} />
          </button>
        </div>
      </section>
      ) : null}

      {step === 2 ? (
      <section className={styles.step} aria-labelledby={`${uid}-s2`}>
        <h2 id={`${uid}-s2`} className={styles.stepTitle} ref={headRef} tabIndex={-1}>
          <span className={styles.stepNo}>2</span> Your résumé
        </h2>
        {selected ? (
          <div className={styles.fileCard}>
            <Icon name="doc" size={26} />
            <div>
              <p className={styles.fileName}>{selected.fileName}</p>
              <p className={styles.muted}>
                {kindLabel(selected)} · {sizeLabel(selected.size)} · {selected.chars.toLocaleString("en-IN")} characters read
              </p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              Replace
            </button>
          </div>
        ) : (
          <button type="button" className={styles.drop} onClick={() => fileRef.current?.click()} disabled={busy}>
            <Icon name="upload" size={28} />
            <span>
              <strong>{phase === "uploading" ? "Reading your résumé…" : "Upload résumé"}</strong>
              <small>PDF or DOCX, up to {MAX_MB} MB</small>
            </span>
          </button>
        )}
        <input ref={fileRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="visually-hidden" onChange={onFile} tabIndex={-1} aria-hidden="true" />
        {phase === "uploading" && selected ? <p className={styles.muted}>Reading your new résumé…</p> : null}
        {resumes.length > 1 ? (
          <div className="field">
            <label className="label" htmlFor={`${uid}-pick`}>
              Or choose a saved version
            </label>
            <select id={`${uid}-pick`} className="input" value={resumeId} onChange={(e) => setResumeId(e.target.value)} disabled={busy}>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.fileName} · {kindLabel(r)} · {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <p className={styles.privacy}>
          <Icon name="lock" size={14} /> Only you can see your résumé. We keep the text we read from it, not the file. Every analyzed version stays available to compare.
        </p>
        {errors.resume ? <p className="field-error">{errors.resume}</p> : null}
        <FormAlert alert={fileAlert} />
        <div className={styles.wizNav}>
          <button type="button" className="btn btn-ghost" onClick={() => setStep(1)} disabled={busy}>
            Back
          </button>
          <button type="button" className="btn btn-primary" onClick={next} disabled={busy}>
            Next: check &amp; analyze <Icon name="arrow" size={18} />
          </button>
        </div>
      </section>
      ) : null}

      {step === 3 ? (
      <section className={styles.step} aria-labelledby={`${uid}-s3`}>
        <h2 id={`${uid}-s3`} className={styles.stepTitle} ref={headRef} tabIndex={-1}>
          <span className={styles.stepNo}>3</span> Check, then analyze
        </h2>
        <dl className={styles.review}>
          <dt>
            Role{" "}
            <button type="button" className={styles.editLink} onClick={() => setStep(1)} disabled={busy}>
              Edit<span className="visually-hidden"> role</span>
            </button>
          </dt>
          <dd>{role.trim() ? `${role.trim()} · ${opportunity === "internship" ? "Internship" : "Job"}` : <span className={styles.missing}>Not entered yet</span>}</dd>
          <dt>
            Job description{" "}
            <button type="button" className={styles.editLink} onClick={() => setStep(1)} disabled={busy}>
              Edit<span className="visually-hidden"> job description</span>
            </button>
          </dt>
          <dd>
            {jdReady ? (
              <>
                <span className={styles.reviewJd}>{jdLines.slice(0, 3).join(" · ").slice(0, 220)}…</span>
                <small>
                  {jdLines.length} lines · {jd.trim().length.toLocaleString("en-IN")} characters
                </small>
              </>
            ) : (
              <span className={styles.missing}>Paste at least a few lines</span>
            )}
          </dd>
          <dt>
            Résumé{" "}
            <button type="button" className={styles.editLink} onClick={() => setStep(2)} disabled={busy}>
              Change<span className="visually-hidden"> résumé</span>
            </button>
          </dt>
          <dd>{selected ? `${selected.fileName} (${kindLabel(selected)})` : <span className={styles.missing}>Not chosen yet</span>}</dd>
        </dl>
        <FormAlert alert={alert} />
        {phase === "failed" ? (
          <div className={styles.failed} role="alert">
            <p>
              <strong>The analysis didn&apos;t finish.</strong> Your role, job description and résumé are kept.
            </p>
            <button type="submit" className="btn btn-primary btn-sm">
              Try again
            </button>
            {failedId ? <span className={styles.muted}>Reference: {failedId.slice(-8)}</span> : null}
          </div>
        ) : null}
        <div className={styles.actions}>
          <button type="button" className="btn btn-ghost" onClick={() => setStep(2)} disabled={busy}>
            Back
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Icon name="bars" size={18} /> {phase === "analyzing" ? "Analyzing…" : phase === "uploading" ? "Reading résumé…" : "Analyze résumé"}
          </button>
          <span className={styles.live} aria-live="polite">
            {phase === "analyzing" ? "Scoring your résumé against this job…" : ""}
          </span>
        </div>
      </section>
      ) : null}
    </form>
  );
}
