"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { bulletDraft } from "@/lib/shared/sprint-config";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./learning.module.scss";

/** Day 7: brief, checklist, link, write-up, a bullet drafted only from these answers, explicit profile opt-in. */
export function SprintDeliverable({ sprint }) {
  const router = useRouter();
  const uid = useId();
  const d = sprint.deliverable;
  const ev = sprint.evidence;
  const [link, setLink] = useState(ev?.link || "");
  const [fields, setFields] = useState(() => Object.fromEntries(d.fields.map((f) => [f.key, ev?.fields?.[f.key] || ""])));
  const [writeup, setWriteup] = useState(ev?.writeup || "");
  const [checklist, setChecklist] = useState(() => d.checklist.map((_, i) => Boolean(ev?.checklist?.[i])));
  const [bullet, setBullet] = useState(ev?.bullet || "");
  const [edited, setEdited] = useState(Boolean(ev?.bullet));
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const draft = bulletDraft(sprint.roleKey, fields);
  const shownBullet = edited ? bullet : draft;

  async function save(e) {
    e.preventDefault();
    setBusy("save");
    setAlert(null);
    setFieldErrors({});
    const res = await postJson("/api/learning/sprint", { action: "evidence", sprintId: sprint.id, link: link.trim(), fields, writeup, checklist, bullet: shownBullet });
    setBusy(null);
    if (!res.ok) {
      setFieldErrors(res.fields || {});
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setAlert({ tone: "success", message: "Evidence saved. It's private to you." });
    router.refresh();
  }

  async function profile(value) {
    setBusy("profile");
    setAlert(null);
    const res = await postJson("/api/learning/sprint", { action: "profile", sprintId: sprint.id, value });
    setBusy(null);
    setAlert(res.ok ? { tone: "success", message: value ? "Added to your profile's projects." : "Removed from your profile." } : { tone: res.tone, message: res.message });
    if (res.ok) router.refresh();
  }

  return (
    <div className={styles.deliverable}>
      <section className={styles.step} aria-labelledby={`${uid}-brief`}>
        <h2 id={`${uid}-brief`} className={styles.stepTitle}>
          {d.title}
        </h2>
        <p>{d.brief}</p>
        <fieldset className={styles.checklist}>
          <legend className="label">Checklist</legend>
          {d.checklist.map((c, i) => (
            <label key={c}>
              <input type="checkbox" checked={checklist[i]} onChange={(e) => setChecklist((l) => l.map((v, j) => (j === i ? e.target.checked : v)))} /> {c}
            </label>
          ))}
        </fieldset>
      </section>

      <form className={styles.step} onSubmit={save} aria-labelledby={`${uid}-ev`}>
        <h2 id={`${uid}-ev`} className={styles.stepTitle}>
          Your evidence
        </h2>
        <p className={styles.privacy}>
          <Icon name="lock" size={16} /> Private by default. Only you can see it unless you add it to your profile below.
        </p>
        <div className="field">
          <label className="label" htmlFor={`${uid}-link`}>
            Project link
          </label>
          <input id={`${uid}-link`} className="input" type="url" inputMode="url" placeholder="https://github.com/you/project" value={link} onChange={(e) => setLink(e.target.value)} required maxLength={300} aria-invalid={Boolean(fieldErrors.link) || undefined} />
          {fieldErrors.link ? <p className="field-error">{fieldErrors.link}</p> : null}
        </div>
        <div className={styles.fieldGrid}>
          {d.fields.map((f) => (
            <div className="field" key={f.key}>
              <label className="label" htmlFor={`${uid}-${f.key}`}>
                {f.label}
              </label>
              <input id={`${uid}-${f.key}`} className="input" placeholder={f.placeholder} maxLength={160} value={fields[f.key]} onChange={(e) => setFields((v) => ({ ...v, [f.key]: e.target.value }))} />
            </div>
          ))}
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-w`}>
            Short write-up
          </label>
          <textarea id={`${uid}-w`} className="input" rows={5} maxLength={1200} required value={writeup} onChange={(e) => setWriteup(e.target.value)} placeholder="What you built, how you checked it, and what you'd improve." aria-invalid={Boolean(fieldErrors.writeup) || undefined} />
          <p className={styles.note}>{writeup.length}/1200 · at least 40 characters</p>
          {fieldErrors.writeup ? <p className="field-error">{fieldErrors.writeup}</p> : null}
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-b`}>
            Résumé bullet (editable)
          </label>
          <textarea
            id={`${uid}-b`}
            className="input"
            rows={3}
            maxLength={240}
            value={shownBullet}
            onChange={(e) => {
              setEdited(true);
              setBullet(e.target.value);
            }}
          />
          <p className={styles.note}>
            Drafted only from your answers above; anything in [brackets] still needs your words.{" "}
            {edited ? (
              <button type="button" className={styles.linkBtn} onClick={() => setEdited(false)}>
                Reset to draft
              </button>
            ) : null}
          </p>
        </div>
        <FormAlert alert={alert} />
        <div className={styles.actions}>
          <button type="submit" className="btn btn-primary" disabled={Boolean(busy)}>
            {busy === "save" ? "Saving…" : ev ? "Update evidence" : "Save evidence"}
          </button>
        </div>
      </form>

      {ev ? (
        <section className={styles.step} aria-labelledby={`${uid}-pr`}>
          <h2 id={`${uid}-pr`} className={styles.stepTitle}>
            Show it on your profile?
          </h2>
          {ev.onProfile ? (
            <>
              <p>This project is on your profile with your link and bullet. Your write-up stays private.</p>
              <div className={styles.actions}>
                <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => profile(false)}>
                  Remove from my profile
                </button>
              </div>
            </>
          ) : (
            <>
              <p>Adding it lists the title, link and résumé bullet under Projects on your profile, where signed-in members can see it. Your write-up stays private.</p>
              <div className={styles.actions}>
                <button type="button" className="btn btn-primary" disabled={Boolean(busy)} onClick={() => profile(true)}>
                  Add to my profile
                </button>
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
