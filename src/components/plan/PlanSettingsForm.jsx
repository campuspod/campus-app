"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./plan.module.scss";

/**
 * F25 plan setup (U01 planning part). Consent is a separate, unticked-by-default checkbox.
 * @param {{ templates:{value:string,label:string}[], tracks:{value:string,label:string}[], languages:{value:string,label:string}[], weekdays:string[], initial:any }} props
 */
export function PlanSettingsForm({ templates, tracks, languages, weekdays, initial }) {
  const uid = useId();
  const router = useRouter();
  const [v, setV] = useState({
    template: initial?.goal?.template || "",
    track: initial?.goal?.track || "internship",
    dailyMinutes: initial?.dailyMinutes || 60,
    days: initial?.days || [1, 2, 3, 4, 5],
    deadline: initial?.deadline || "",
    languages: initial?.languages || [],
    consent: Boolean(initial?.consentAt),
  });
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }));
  const toggle = (k, val) => setV((x) => ({ ...x, [k]: x[k].includes(val) ? x[k].filter((d) => d !== val) : [...x[k], val] }));

  async function submit(e) {
    e.preventDefault();
    if (!v.template) return setAlert({ tone: "error", message: "Choose a goal role." });
    if (!v.days.length) return setAlert({ tone: "error", message: "Pick at least one day you can study." });
    if (!v.consent) return setAlert({ tone: "error", message: "Tick the consent box to build a plan." });
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/plan", {
      action: "settings",
      values: { goal: { template: v.template, track: v.track }, dailyMinutes: Number(v.dailyMinutes), days: v.days, deadline: v.deadline || null, languages: v.languages, consent: true },
    });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.grid}>
        <div className="field">
          <label className="label" htmlFor={`${uid}-role`}>
            Goal role
          </label>
          <select id={`${uid}-role`} className="input" value={v.template} onChange={(e) => set("template", e.target.value)} disabled={busy}>
            <option value="">Choose a role</option>
            {templates.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-track`}>
            Looking for
          </label>
          <select id={`${uid}-track`} className="input" value={v.track} onChange={(e) => set("track", e.target.value)} disabled={busy}>
            {tracks.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-min`}>
            Minutes per study day
          </label>
          <input id={`${uid}-min`} className="input" type="number" min={15} max={240} step={5} value={v.dailyMinutes} onChange={(e) => set("dailyMinutes", e.target.value)} disabled={busy} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-date`}>
            Target date (optional)
          </label>
          <input id={`${uid}-date`} className="input" type="date" value={v.deadline} onChange={(e) => set("deadline", e.target.value)} disabled={busy} aria-describedby={`${uid}-date-hint`} />
          <p id={`${uid}-date-hint`} className={styles.hint}>
            For example, a placement drive. Used only to warn you if the time is short.
          </p>
        </div>
      </div>

      <fieldset className={styles.checks} disabled={busy}>
        <legend className="label">Days you can study</legend>
        {weekdays.map((d, i) => (
          <label key={d} className={styles.check}>
            <input type="checkbox" checked={v.days.includes(i)} onChange={() => toggle("days", i)} /> {d}
          </label>
        ))}
      </fieldset>

      <fieldset className={styles.checks} disabled={busy}>
        <legend className="label">Coding languages (optional)</legend>
        {languages.map((l) => (
          <label key={l.value} className={styles.check}>
            <input type="checkbox" checked={v.languages.includes(l.value)} onChange={() => toggle("languages", l.value)} /> {l.label}
          </label>
        ))}
      </fieldset>

      <label className={styles.consent}>
        <input type="checkbox" checked={v.consent} onChange={(e) => set("consent", e.target.checked)} disabled={busy || Boolean(initial?.consentAt)} />
        <span>
          Use my quiz, DSA, revision and learning records to plan my study. Only I can see my plan. You can stop planning at any time, which deletes your plan.
        </span>
      </label>

      <FormAlert alert={alert} />
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : initial?.consentAt ? "Save and rebuild today's plan" : "Build my plan"}
        </button>
      </div>
    </form>
  );
}
