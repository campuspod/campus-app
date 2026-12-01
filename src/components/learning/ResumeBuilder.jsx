"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./learning.module.scss";

const PDF_EXTRA = new Set([..."€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ"]);
const pdfUnsupported = (text) => [...new Set([...text].filter((ch) => ch !== "\n" && ch.codePointAt(0) > 255 && !PDF_EXTRA.has(ch)))];
const KIND = { missing_required: "New bullet for a missing skill", weak_required: "Stronger evidence", weak_unclear: "Stronger evidence", skills_add: "Added to Skills", exact_term: "Job's exact term", metric: "Measurable result", api_detail: "API detail", summary: "Summary", evidence: "Your evidence" };

const flat = (c) =>
  [c.contact.name, c.contact.email, c.contact.phone, c.contact.location, c.contact.links, c.summary, ...c.skills, ...c.education.flatMap((e) => [e.school, e.degree, e.dates, e.details]), ...c.experience.flatMap((x) => [x.title, x.org, x.dates, ...x.bullets]), ...c.projects.flatMap((p) => [p.name, p.tech, p.link, ...p.bullets])].join("\n");

function Field({ id, label, value, onChange, max, area, rows = 3, hint }) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {area ? <textarea id={id} className="input" rows={rows} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} /> : <input id={id} className="input" maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} />}
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

function Preview({ c }) {
  const contact = [c.contact.email, c.contact.phone, c.contact.location, c.contact.links].filter((x) => x.trim()).join("  |  ");
  return (
    <article className={styles.preview} aria-label="Résumé preview">
      {c.contact.name ? <h2 className={styles.pvName}>{c.contact.name}</h2> : null}
      {contact ? <p className={styles.pvContact}>{contact}</p> : null}
      {c.summary.trim() ? (
        <>
          <h3 className={styles.pvHead}>Summary</h3>
          <p>{c.summary}</p>
        </>
      ) : null}
      {c.skills.length ? (
        <>
          <h3 className={styles.pvHead}>Skills</h3>
          <p>{c.skills.join(", ")}</p>
        </>
      ) : null}
      {c.education.length ? (
        <>
          <h3 className={styles.pvHead}>Education</h3>
          {c.education.map((e, i) => (
            <div key={i}>
              <p className={styles.pvItem}>
                {[e.school, e.degree].filter(Boolean).join(" — ")}
                {e.dates ? ` (${e.dates})` : ""}
              </p>
              {e.details ? <p>{e.details}</p> : null}
            </div>
          ))}
        </>
      ) : null}
      {[
        ["Experience", c.experience, (x) => [x.title, x.org].filter(Boolean).join(" — ") + (x.dates ? ` (${x.dates})` : "")],
        ["Projects", c.projects, (p) => [p.name, p.tech].filter(Boolean).join(" — ") + (p.link ? ` (${p.link})` : "")],
      ].map(([label, items, title]) =>
        items.length ? (
          <div key={label}>
            <h3 className={styles.pvHead}>{label}</h3>
            {items.map((it, i) => (
              <div key={i}>
                {title(it) ? <p className={styles.pvItem}>{title(it)}</p> : null}
                <ul>
                  {it.bullets.filter((b) => b.trim()).map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null,
      )}
    </article>
  );
}

export function ResumeBuilder({ draft, target, rechecks }) {
  const router = useRouter();
  const uid = useId();
  const [c, setC] = useState(draft.content);
  const [version, setVersion] = useState(draft.version);
  const [edited, setEdited] = useState(false);
  const [dirty, setDirty] = useState(draft.dirty);
  const [view, setView] = useState("edit");
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  const [saved, setSaved] = useState(draft.savedVersions.at(-1) || null);
  const bad = useMemo(() => pdfUnsupported(flat(c)), [c]);

  const update = (fn) => {
    setC((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setEdited(true);
    setDirty(true);
  };

  async function save() {
    setBusy("save");
    setAlert(null);
    const content = { ...c, skills: c.skills.map((s) => s.trim()).filter(Boolean), experience: c.experience.map((x) => ({ ...x, bullets: x.bullets.map((b) => b.trim()).filter(Boolean) })), projects: c.projects.map((p) => ({ ...p, bullets: p.bullets.map((b) => b.trim()).filter(Boolean) })) };
    const res = await postJson(`/api/learning/drafts/${draft.id}`, { action: "save", version, content });
    setBusy(null);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.status === 409 ? "This draft changed in another tab. Reload to get the latest, then save again." : res.message });
    setVersion((v) => v + 1);
    setEdited(false);
    setDirty(false);
    setSaved({ resumeId: res.data.resumeId, version: res.data.version });
    setAlert({ tone: "success", message: `Saved as Built résumé v${res.data.version}. Your uploaded résumé and earlier versions are unchanged.` });
    router.refresh();
  }

  async function undo(appliedId) {
    setBusy(`undo-${appliedId}`);
    const res = await postJson(`/api/learning/drafts/${draft.id}`, { action: "undo", version, appliedId });
    setBusy(null);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    router.refresh(); // remounts with the server's content (keyed by version)
  }

  async function recheck() {
    setBusy("recheck");
    setAlert(null);
    const res = await postJson(`/api/learning/drafts/${draft.id}`, { action: "recheck", requestId: crypto.randomUUID() });
    if (!res.ok) {
      setBusy(null);
      return setAlert({ tone: res.tone, message: res.message });
    }
    router.push(res.data.next);
  }

  const itemList = (key, blank, render) => (
    <>
      {c[key].map((it, i) => (
        <fieldset key={i} className={styles.bItem}>
          <legend>
            {key === "education" ? "Education" : key === "experience" ? "Role" : "Project"} {i + 1}
          </legend>
          {render(it, i)}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => update((n) => n[key].splice(i, 1))}>
            Remove
          </button>
        </fieldset>
      ))}
      <button type="button" className="btn btn-outline btn-sm" onClick={() => update((n) => n[key].push(blank()))} disabled={c[key].length >= (key === "education" ? 4 : 8)}>
        <Icon name="plus" size={16} /> Add
      </button>
    </>
  );
  const bulletsField = (key, it, i) => (
    <Field id={`${uid}-${key}-${i}-b`} label="Bullets (one per line)" area rows={5} max={3700} value={it.bullets.join("\n")} onChange={(v) => update((n) => (n[key][i].bullets = v.split("\n").slice(0, 12)))} />
  );

  return (
    <div className={styles.builder}>
      <div className={styles.builderBar}>
        <p className={styles.muted}>
          Target: <strong>{target.role}</strong> · same job description as the report you started from
        </p>
        <div className={styles.segmented} role="group" aria-label="View">
          {[
            ["edit", "Edit"],
            ["preview", "Preview"],
          ].map(([v, l]) => (
            <button key={v} type="button" className={styles.segOption} data-checked={view === v || undefined} aria-pressed={view === v} onClick={() => setView(v)}>
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.builderGrid}>
        <div className={styles.builderMain}>
          {view === "preview" ? (
            <Preview c={c} />
          ) : (
            <form className={styles.setup} onSubmit={(e) => e.preventDefault()} noValidate>
              <section className={styles.step} aria-labelledby={`${uid}-ct`}>
                <h2 id={`${uid}-ct`} className={styles.stepTitle}>
                  Contact
                </h2>
                <div className={styles.fieldGrid}>
                  <Field id={`${uid}-name`} label="Full name" max={80} value={c.contact.name} onChange={(v) => update((n) => (n.contact.name = v))} />
                  <Field id={`${uid}-email`} label="Email" max={120} value={c.contact.email} onChange={(v) => update((n) => (n.contact.email = v))} />
                  <Field id={`${uid}-phone`} label="Phone" max={30} value={c.contact.phone} onChange={(v) => update((n) => (n.contact.phone = v))} />
                  <Field id={`${uid}-loc`} label="City" max={80} value={c.contact.location} onChange={(v) => update((n) => (n.contact.location = v))} />
                </div>
                <Field id={`${uid}-links`} label="Links (GitHub, LinkedIn, portfolio)" max={240} value={c.contact.links} onChange={(v) => update((n) => (n.contact.links = v))} />
              </section>
              <section className={styles.step} aria-labelledby={`${uid}-sm`}>
                <h2 id={`${uid}-sm`} className={styles.stepTitle}>
                  Summary
                </h2>
                <Field id={`${uid}-summary`} label="One or two lines" area max={600} value={c.summary} onChange={(v) => update((n) => (n.summary = v))} />
              </section>
              <section className={styles.step} aria-labelledby={`${uid}-sk`}>
                <h2 id={`${uid}-sk`} className={styles.stepTitle}>
                  Skills
                </h2>
                <Field id={`${uid}-skills`} label="Skills, separated by commas" area rows={2} max={1700} value={c.skills.join(", ")} onChange={(v) => update((n) => (n.skills = v.split(",").map((s) => s.trimStart()).slice(0, 40)))} hint="List only skills you can talk about in an interview." />
              </section>
              <section className={styles.step} aria-labelledby={`${uid}-ed`}>
                <h2 id={`${uid}-ed`} className={styles.stepTitle}>
                  Education
                </h2>
                {itemList("education", () => ({ school: "", degree: "", dates: "", details: "" }), (e, i) => (
                  <div className={styles.fieldGrid}>
                    <Field id={`${uid}-ed${i}s`} label="School / college" max={120} value={e.school} onChange={(v) => update((n) => (n.education[i].school = v))} />
                    <Field id={`${uid}-ed${i}d`} label="Degree" max={120} value={e.degree} onChange={(v) => update((n) => (n.education[i].degree = v))} />
                    <Field id={`${uid}-ed${i}t`} label="Dates" max={40} value={e.dates} onChange={(v) => update((n) => (n.education[i].dates = v))} />
                    <Field id={`${uid}-ed${i}x`} label="Details (optional)" max={300} value={e.details} onChange={(v) => update((n) => (n.education[i].details = v))} />
                  </div>
                ))}
              </section>
              <section className={styles.step} aria-labelledby={`${uid}-ex`}>
                <h2 id={`${uid}-ex`} className={styles.stepTitle}>
                  Experience
                </h2>
                {itemList("experience", () => ({ title: "", org: "", dates: "", bullets: [] }), (x, i) => (
                  <>
                    <div className={styles.fieldGrid}>
                      <Field id={`${uid}-ex${i}t`} label="Title" max={120} value={x.title} onChange={(v) => update((n) => (n.experience[i].title = v))} />
                      <Field id={`${uid}-ex${i}o`} label="Organisation" max={120} value={x.org} onChange={(v) => update((n) => (n.experience[i].org = v))} />
                      <Field id={`${uid}-ex${i}d`} label="Dates" max={40} value={x.dates} onChange={(v) => update((n) => (n.experience[i].dates = v))} />
                    </div>
                    {bulletsField("experience", x, i)}
                  </>
                ))}
              </section>
              <section className={styles.step} aria-labelledby={`${uid}-pr`}>
                <h2 id={`${uid}-pr`} className={styles.stepTitle}>
                  Projects
                </h2>
                {itemList("projects", () => ({ name: "", tech: "", link: "", bullets: [] }), (p, i) => (
                  <>
                    <div className={styles.fieldGrid}>
                      <Field id={`${uid}-pr${i}n`} label="Project name" max={120} value={p.name} onChange={(v) => update((n) => (n.projects[i].name = v))} />
                      <Field id={`${uid}-pr${i}t`} label="Tech" max={160} value={p.tech} onChange={(v) => update((n) => (n.projects[i].tech = v))} />
                      <Field id={`${uid}-pr${i}l`} label="Link (optional)" max={240} value={p.link} onChange={(v) => update((n) => (n.projects[i].link = v))} />
                    </div>
                    {bulletsField("projects", p, i)}
                  </>
                ))}
              </section>
            </form>
          )}
        </div>

        <aside className={styles.builderSide} aria-label="Save, download and recheck">
          <div className={styles.step}>
            <h2 className={styles.stepTitle}>Save and recheck</h2>
            <p className={styles.muted}>{dirty ? "You have changes that aren't saved as a version yet." : saved ? `Saved as Built résumé v${saved.version}.` : "Not saved yet."}</p>
            {bad.length ? (
              <p className={styles.warn} role="status">
                The PDF uses standard fonts, so these characters will show as “?”: {bad.join(" ")}
              </p>
            ) : null}
            <FormAlert alert={alert} />
            <div className={styles.sideActions}>
              <button type="button" className="btn btn-primary" onClick={save} disabled={Boolean(busy)}>
                {busy === "save" ? "Saving…" : "Save version"}
              </button>
              {dirty || !saved ? (
                <span className={styles.muted}>Save to download or recheck.</span>
              ) : (
                <>
                  <a className="btn btn-outline" href={`/api/learning/drafts/${draft.id}/pdf`} download>
                    <Icon name="doc" size={18} /> Download PDF
                  </a>
                  <button type="button" className="btn btn-outline" onClick={recheck} disabled={Boolean(busy)}>
                    <Icon name="bars" size={18} /> {busy === "recheck" ? "Rechecking…" : "Recheck ATS match"}
                  </button>
                </>
              )}
            </div>
            {rechecks.length ? (
              <ul className={styles.recheckList}>
                {rechecks.map((r) => (
                  <li key={r.id}>
                    <Link href={`/learning/compare/${r.id}`}>
                      {r.resumeName}: {r.total}/100
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className={styles.step}>
            <h2 className={styles.stepTitle}>Applied changes</h2>
            {draft.applied.length ? (
              <ul className={styles.appliedList}>
                {draft.applied.map((x) => (
                  <li key={x.id}>
                    <p className={styles.recLabel}>
                      {KIND[x.recKind || x.kind] || "Change"} · {x.section}
                    </p>
                    {x.before ? <p className={styles.appliedBefore}>{x.before}</p> : null}
                    <p className={styles.appliedAfter}>{x.after}</p>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => undo(x.id)} disabled={Boolean(busy) || edited} title={edited ? "Save your edits first" : undefined}>
                      {busy === `undo-${x.id}` ? "Undoing…" : "Undo"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.muted}>Nothing applied yet. Use Apply to draft on your report.</p>
            )}
            {edited && draft.applied.length ? <p className={styles.muted}>Save your edits before undoing a change.</p> : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
