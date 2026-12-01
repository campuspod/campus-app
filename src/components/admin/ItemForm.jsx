"use client";

import { useId, useState } from "react";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { PLACEMENT_ARTS, PLACEMENT_THEMES } from "@/lib/shared/cms-fields";
import { BRANCH_KEYS, OPPORTUNITY_MODES, OPPORTUNITY_TYPES } from "@/lib/shared/opportunity-options";
import { ROUNDS } from "@/lib/shared/interview";
import { SKILLS } from "@/lib/shared/skills";
import { FormAlert } from "@/components/auth/fields";
import { PromotedCard } from "@/components/cms/PromotedCard";
import styles from "./AdminForms.module.scss";

const FIELDS = {
  announcements: [
    { name: "title", label: "Title", min: 3, max: 120 },
    { name: "body", label: "Message", min: 3, max: 600, multiline: true },
    { name: "link", label: "Link (optional)", max: 500, link: true, hint: "A site path like /explore or a full https:// link." },
  ],
  placements: [
    { name: "sponsor", label: "Sponsor (admins only)", min: 2, max: 80 },
    { name: "kind", label: "Label", min: 2, max: 30, hint: "Shown above the title, e.g. Hackathon or Event." },
    { name: "title", label: "Title", min: 3, max: 60 },
    { name: "link", label: "“View details” link", max: 500, link: true, required: true, hint: "A site path like /explore or a full https:// link." },
  ],
  opportunities: [
    { name: "title", label: "Title", min: 3, max: 120, hint: "e.g. Software Engineering Intern" },
    { name: "organization", label: "Organisation", min: 2, max: 80 },
    { name: "location", label: "Location", min: 2, max: 80, hint: "City, or Remote" },
    { name: "compensation", label: "Stipend / salary (optional)", max: 80, optional: true, hint: "As stated in the posting, e.g. ₹25,000/month" },
    { name: "applyLink", label: "Apply link", max: 500, external: true, hint: "The organisation's own application page (https://)." },
    { name: "sourceLink", label: "Official source", max: 500, external: true, hint: "Where this posting is officially announced (https://). Shown to students." },
    { name: "description", label: "Description", min: 20, max: 3000, multiline: true },
    { name: "eligibility", label: "Eligibility (optional)", max: 600, multiline: true, optional: true, hint: "Who can apply, as stated in the posting." },
    // F26: explicit rules only, copied from the official posting. Leave blank when the posting doesn't state them.
    { name: "minCgpa", label: "Minimum CGPA (optional)", max: 5, optional: true, hint: "Out of 10, e.g. 7 or 7.5." },
    { name: "batches", label: "Eligible batches (optional)", max: 100, optional: true, hint: "Graduation years, comma-separated, e.g. 2026, 2027." },
    { name: "branches", label: "Eligible branches (optional)", max: 200, optional: true, hint: `Comma-separated keys: ${BRANCH_KEYS.join(", ")}.` },
    { name: "maxBacklogs", label: "Maximum active backlogs (optional)", max: 3, optional: true, hint: "e.g. 0 for no active backlogs." },
  ],
  // F27: Campus Pod's own interview questions; students see key points and the model answer only after submitting.
  interviewQuestions: [
    { name: "title", label: "Question", min: 10, max: 500, multiline: true },
    { name: "keyPoints", label: "Key points", min: 10, max: 1500, multiline: true, hint: "What a complete answer covers, one point per line." },
    { name: "followUp", label: "Follow-up question (optional)", max: 300, optional: true },
    { name: "modelAnswer", label: "Model answer (optional)", max: 3000, multiline: true, optional: true },
  ],
};

const LABELS = { burgundy: "Charcoal", peach: "Soft orange", cube: "Cube", arcs: "Arcs", none: "None" };

/** ISO → value for <input type="datetime-local"> in the admin's local time. */
function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(local) {
  if (!local) return null;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "invalid" : d.toISOString();
}

function initialValues(kind, item) {
  const base = { audience: item?.audience ?? "all", startsAt: toLocalInput(item?.startsAt ?? new Date().toISOString()), endsAt: toLocalInput(item?.endsAt) };
  for (const f of FIELDS[kind]) base[f.name] = Array.isArray(item?.[f.name]) ? item[f.name].join(", ") : typeof item?.[f.name] === "number" ? String(item[f.name]) : (item?.[f.name] ?? "");
  if (kind === "placements") {
    base.theme = item?.theme ?? "burgundy";
    base.art = item?.art ?? "cube";
  }
  if (kind === "interviewQuestions") {
    base.round = item?.round ?? "technical";
    base.skill = item?.skill ?? "";
  }
  if (kind === "opportunities") {
    base.type = item?.type ?? "internship";
    base.workMode = item?.workMode ?? "remote";
  }
  return base;
}

/**
 * Create (no item) or edit (draft item) an announcement or placement.
 * @param {{kind:"announcements"|"placements", item?:any, colleges:{id:string,name:string}[], onDone:(item:any)=>void, onCancel:()=>void}} props
 */
export function ItemForm({ kind, item, colleges, onDone, onCancel }) {
  const uid = useId();
  const [values, setValues] = useState(() => initialValues(kind, item));
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));

  function validate() {
    const next = {};
    for (const f of FIELDS[kind]) {
      const v = String(values[f.name] || "").trim();
      if (f.external) {
        const msg = rules.externalLink(v);
        if (msg) next[f.name] = msg;
      } else if (f.optional) {
        if (v.length > f.max) next[f.name] = `${f.label} must be ${f.max} characters or fewer.`;
      } else if (f.link) {
        const msg = f.required && !v ? "Add the link for “View details”." : rules.link(v);
        if (msg) next[f.name] = msg;
      } else if (v.length < f.min) next[f.name] = `${f.label} needs at least ${f.min} characters.`;
    }
    const start = toIso(values.startsAt);
    const end = toIso(values.endsAt);
    if (!start || start === "invalid") next.startsAt = "Pick a start date and time.";
    if (kind === "placements" && !end) next.endsAt = "Placements need an end date.";
    if (kind === "opportunities" && !end) next.endsAt = "Add the apply-by date.";
    if (end === "invalid") next.endsAt = "Pick a valid end date.";
    if (start && end && start !== "invalid" && end !== "invalid" && end <= start) next.endsAt = "End must be after the start.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    if (!validate()) return;
    const payload = { ...values, startsAt: toIso(values.startsAt), endsAt: toIso(values.endsAt) };
    for (const f of FIELDS[kind]) payload[f.name] = String(values[f.name] || "").trim();
    if (kind === "announcements") {
      if (!payload.link) delete payload.link;
      if (!payload.endsAt) delete payload.endsAt;
    }
    setBusy(true);
    const res = item
      ? await postJson(`/api/admin/items/${kind}/${item.id}`, { action: "update", version: item.version, values: payload })
      : await postJson(`/api/admin/items/${kind}`, { values: payload });
    setBusy(false);
    if (!res.ok) {
      if (res.fields) {
        setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, v]) => [k.replace(/^values\./, ""), v])));
      }
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    onDone(res.data);
  }

  const field = (f) => {
    const id = `${uid}-${f.name}`;
    const err = errors[f.name];
    const Tag = f.multiline ? "textarea" : "input";
    const describedBy = [err ? `${id}-err` : null, f.hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
    return (
      <div key={f.name} className={`field ${f.multiline ? styles.wide : ""}`}>
        <label className="label" htmlFor={id}>
          {f.label}
        </label>
        <Tag
          id={id}
          className="input"
          value={values[f.name]}
          onChange={set(f.name)}
          maxLength={f.max}
          rows={f.multiline ? 4 : undefined}
          inputMode={f.link ? "url" : undefined}
          aria-invalid={err ? "true" : undefined}
          aria-describedby={describedBy}
        />
        {f.hint ? (
          <p id={`${id}-hint`} className="field-hint">
            {f.hint}
          </p>
        ) : null}
        {err ? (
          <p id={`${id}-err`} className="field-error">
            {err}
          </p>
        ) : null}
      </div>
    );
  };

  const dateField = (name, label) => {
    const id = `${uid}-${name}`;
    const err = errors[name];
    return (
      <div className="field">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        <input
          id={id}
          type="datetime-local"
          className="input"
          value={values[name]}
          onChange={set(name)}
          aria-invalid={err ? "true" : undefined}
          aria-describedby={err ? `${id}-err` : undefined}
        />
        {err ? (
          <p id={`${id}-err`} className="field-error">
            {err}
          </p>
        ) : null}
      </div>
    );
  };

  const select = (name, label, options) => {
    const id = `${uid}-${name}`;
    return (
      <div className="field">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        <select id={id} className="input" value={values[name]} onChange={set(name)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  };

  const form = (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.grid}>
        {FIELDS[kind].map(field)}
        {kind === "placements" ? (
          <>
            {select("theme", "Colour", PLACEMENT_THEMES.map((v) => ({ value: v, label: LABELS[v] })))}
            {select("art", "Artwork", PLACEMENT_ARTS.map((v) => ({ value: v, label: LABELS[v] })))}
          </>
        ) : null}
        {kind === "opportunities" ? (
          <>
            {select("type", "Type", OPPORTUNITY_TYPES)}
            {select("workMode", "Work mode", OPPORTUNITY_MODES)}
          </>
        ) : null}
        {kind === "interviewQuestions" ? (
          <>
            {select("round", "Round", ROUNDS)}
            {select("skill", "Skill (optional)", [{ value: "", label: "No specific skill" }, ...SKILLS.map((x) => ({ value: x.key, label: x.label }))])}
          </>
        ) : null}
        {select("audience", "Audience", [{ value: "all", label: "Everyone" }, ...colleges.map((c) => ({ value: c.id, label: c.name }))])}
        <span aria-hidden="true" />
        {dateField("startsAt", kind === "opportunities" ? "Visible from" : "Starts")}
        {dateField("endsAt", kind === "placements" ? "Ends" : kind === "opportunities" ? "Apply by" : "Ends (optional)")}
      </div>
      <FormAlert alert={alert} />
      <div className={styles.buttons}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Saving…" : item ? "Save draft" : "Create draft"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );

  if (kind !== "placements") return form;
  return (
    <div className={styles.withPreview}>
      {form}
      <div className={styles.preview}>
        <p className={styles.previewLabel}>Preview</p>
        <PromotedCard item={values} preview />
      </div>
    </div>
  );
}
