"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./learning.module.scss";

const BLANK = /\[\[([a-z]+)\|([^\]]+)\]\]/g;
const blanksOf = (text) => [...String(text || "").matchAll(BLANK)].map((m) => ({ key: m[1], label: m[2] }));
const fill = (text, values) => String(text).replace(BLANK, (_, k, label) => (values[k]?.trim() ? values[k].trim() : `[${label}]`));

/** Shared draft handle: creates the draft on first use (idempotent per click). */
function useDraft(analysisId, initial) {
  const [draft, setDraft] = useState(initial ? { id: initial.id, version: initial.version } : null);
  async function ensure(from = "resume") {
    if (draft) return { ok: true, draft };
    const res = await postJson("/api/learning/drafts", { action: "create", analysisId, from, requestId: crypto.randomUUID() });
    if (!res.ok) return res;
    const next = { id: res.data.id, version: 1 };
    setDraft(next);
    return { ok: true, draft: next };
  }
  return { draft, setDraft, ensure };
}

function Recommendation({ rec, analysisId, applied, onApply }) {
  const uid = useId();
  const blanks = blanksOf(rec.suggested);
  const [values, setValues] = useState({});
  const [copied, setCopied] = useState(false);
  const ready = blanks.every((b) => values[b.key]?.trim());
  const preview = fill(rec.suggested, values);
  return (
    <li className={styles.rec} data-applied={applied || undefined}>
      <div className={styles.recCols}>
        <div>
          <p className={styles.recLabel}>Current wording</p>
          {rec.current ? <blockquote className={styles.recCurrent}>{rec.current}</blockquote> : <p className={styles.recNone}>Not in your résumé yet</p>}
        </div>
        <div>
          <p className={styles.recLabel}>Suggested wording</p>
          <p className={styles.recSuggested}>{preview}</p>
        </div>
      </div>
      <p className={styles.recWhy}>
        <strong>Why this helps for this role:</strong> {rec.why}
      </p>
      {blanks.length ? (
        <fieldset className={styles.recFacts}>
          <legend>Add your own facts — only what&apos;s true. We won&apos;t include anything you leave blank.</legend>
          {blanks.map((b) => (
            <div className="field" key={b.key}>
              <label className="label" htmlFor={`${uid}-${b.key}`}>
                {b.label}
              </label>
              <input id={`${uid}-${b.key}`} className="input" maxLength={120} value={values[b.key] || ""} onChange={(e) => setValues((v) => ({ ...v, [b.key]: e.target.value }))} />
            </div>
          ))}
        </fieldset>
      ) : null}
      <div className={styles.recActions}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(preview);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="btn btn-primary btn-sm" disabled={applied || !ready} onClick={() => onApply(rec, values)} aria-describedby={!ready ? `${uid}-need` : undefined}>
          {applied ? "Applied to draft" : "Apply to draft"}
        </button>
        {!ready && !applied ? (
          <span id={`${uid}-need`} className={styles.recNeed}>
            Fill in {blanks.filter((b) => !values[b.key]?.trim()).length} {blanks.length === 1 ? "fact" : "facts"} to apply
          </span>
        ) : null}
      </div>
    </li>
  );
}

export function Recommendations({ analysisId, groups, initialDraft, appliedIds }) {
  const router = useRouter();
  const { draft, ensure } = useDraft(analysisId, initialDraft);
  const [applied, setApplied] = useState(new Set(appliedIds));
  const [alert, setAlert] = useState(null);

  async function onApply(rec, values) {
    setAlert(null);
    const d = await ensure();
    if (!d.ok) return setAlert({ tone: d.tone, message: d.message });
    const res = await postJson(`/api/learning/drafts/${d.draft.id}`, { action: "apply", analysisId, suggestionId: rec.id, values });
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.status === 409 ? "Your draft changed in another tab. Reload this page and try again." : res.message });
      return;
    }
    setApplied((s) => new Set([...s, rec.id]));
    setAlert({ tone: "success", message: `Applied to your résumé draft. Review it in Build my résumé.` });
    router.refresh();
  }

  return (
    <>
      <FormAlert alert={alert} />
      {draft ? (
        <p className={styles.note}>
          Changes go to your <Link href={`/learning/build/${draft.id}`}>résumé draft</Link>, never to your uploaded file.
        </p>
      ) : null}
      {groups.map((g) => (
        <section key={g.section} className={styles.recGroup} aria-labelledby={`rec-${g.section}`}>
          <h3 id={`rec-${g.section}`} className={styles.recGroupTitle}>
            {g.section}
          </h3>
          <ul className={styles.recList}>
            {g.items.map((r) => (
              <Recommendation key={r.id} rec={r} analysisId={analysisId} applied={applied.has(r.id)} onApply={onApply} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** I know this skill → truthful evidence form; Teach me → the module (or an honest empty state). */
export function GapActions({ skill, label, hasModule, analysisId, initialDraft, prefillFromModule, inModule = false }) {
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(Boolean(prefillFromModule));
  const [f, setF] = useState({ kind: "project", where: "", what: "", tools: "", outcome: "", link: "" });
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const { ensure } = useDraft(analysisId, initialDraft);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setAlert(null);
    setFieldErrors({});
    const res = await postJson("/api/learning/evidence", { skill, source: prefillFromModule ? "module" : "self", fields: f });
    setBusy(false);
    if (!res.ok) {
      setFieldErrors(Object.fromEntries(Object.entries(res.fields || {}).map(([k, v]) => [k.replace(/^fields\./, ""), v])));
      return setAlert({ tone: res.tone, message: res.message });
    }
    setSaved(res.data);
  }

  async function applyToDraft() {
    setBusy(true);
    const d = await ensure();
    if (!d.ok) {
      setBusy(false);
      return setAlert({ tone: d.tone, message: d.message });
    }
    const res = await postJson(`/api/learning/drafts/${d.draft.id}`, { action: "apply_evidence", evidenceId: saved.id });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.status === 409 ? "Your draft changed in another tab. Reload and try again." : res.message });
    setAlert({ tone: "success", message: "Added to your résumé draft." });
    router.refresh();
  }

  return (
    <div className={styles.gapActions}>
      {inModule ? null : (
        <div className={styles.recActions}>
          <button type="button" className="btn btn-outline btn-sm" aria-expanded={open} aria-controls={`${uid}-form`} onClick={() => setOpen((o) => !o)}>
            I know this skill
          </button>
          {hasModule ? (
            <Link href={`/learning/modules/${skill}?a=${analysisId}`} className="btn btn-primary btn-sm">
              Teach me this skill
            </Link>
          ) : (
            <span className={styles.recNeed}>
              No lesson for {label} yet. <Link href={`/practice?skill=${skill}`}>See practice questions</Link>
            </span>
          )}
        </div>
      )}
      {open ? (
        saved ? (
          <div id={`${uid}-form`} className={styles.evidenceSaved}>
            <p>
              <strong>Your bullet:</strong> {saved.bullet}
            </p>
            <p className={styles.muted}>Built only from your answers. It&apos;s saved privately; nothing changes until you add it.</p>
            {analysisId ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={applyToDraft} disabled={busy}>
                Add to my résumé draft
              </button>
            ) : (
              <p className={styles.note}>Open a report and use Build my résumé to add it to a draft.</p>
            )}
            <FormAlert alert={alert} />
          </div>
        ) : (
          <form id={`${uid}-form`} className={styles.evidenceForm} onSubmit={save} noValidate>
            <p className={styles.muted}>Describe where you really used {label}. Your answers become the bullet word for word — nothing is added.</p>
            <fieldset className={styles.segField}>
              <legend className="label">Where was it?</legend>
              <div className={styles.segmented}>
                {[
                  ["project", "A project"],
                  ["experience", "A role or internship"],
                ].map(([v, l]) => (
                  <label key={v} className={styles.segOption} data-checked={f.kind === v || undefined}>
                    <input type="radio" className="visually-hidden" name={`${uid}-kind`} checked={f.kind === v} onChange={() => setF((x) => ({ ...x, kind: v }))} />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            {[
              ["where", f.kind === "project" ? "Project name" : "Role and organisation", 100],
              ["what", "What you did with it (start with a verb)", 200],
              ["tools", "Tools or libraries (optional)", 120],
              ["outcome", "Result or outcome (optional, only if true)", 160],
              ["link", "Link (optional, https://)", 300],
            ].map(([k, l, max]) => (
              <div className="field" key={k}>
                <label className="label" htmlFor={`${uid}-${k}`}>
                  {l}
                </label>
                <input
                  id={`${uid}-${k}`}
                  className="input"
                  maxLength={max}
                  value={f[k]}
                  onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}
                  aria-invalid={fieldErrors[k] ? "true" : undefined}
                />
                {fieldErrors[k] ? <p className="field-error">{fieldErrors[k]}</p> : null}
              </div>
            ))}
            <FormAlert alert={alert} />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "Saving…" : "Save evidence"}
            </button>
          </form>
        )
      ) : null}
    </div>
  );
}

export function BuildButtons({ analysisId, draftId }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  async function build(from) {
    setBusy(from);
    setAlert(null);
    const res = await postJson("/api/learning/drafts", { action: "create", analysisId, from, requestId: crypto.randomUUID() });
    setBusy(null);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    router.push(res.data.next);
  }
  return (
    <div className={styles.buildBox}>
      {draftId ? (
        <Link href={`/learning/build/${draftId}`} className="btn btn-primary">
          <Icon name="doc" size={18} /> Continue my résumé draft
        </Link>
      ) : (
        <>
          <button type="button" className="btn btn-primary" onClick={() => build("resume")} disabled={Boolean(busy)}>
            <Icon name="doc" size={18} /> {busy === "resume" ? "Opening…" : "Build my résumé from this version"}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => build("profile")} disabled={Boolean(busy)}>
            {busy === "profile" ? "Opening…" : "Start from my profile"}
          </button>
        </>
      )}
      <FormAlert alert={alert} />
    </div>
  );
}
