"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { PhotoControl } from "@/components/profile/ProfileForm";
import styles from "./AdminForms.module.scss";

/** F33: an admin's staff profile — no student sections (skills, projects, achievements, certificates). */
export function StaffProfileForm({ initial, image, photosReady }) {
  const uid = useId();
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (v.name.trim().length < 2) next.name = "Enter your name.";
    if (v.title.trim().length < 2) next.title = "Add your designation, e.g. Co-founder.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/admin/profile", { name: v.name.trim(), title: v.title.trim(), about: v.about.trim(), linkedin: v.linkedin.trim() });
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fields || {});
      return setAlert({ tone: res.tone, message: res.message });
    }
    setAlert({ tone: "success", message: "Profile saved. Members now see this name and designation with an Admin badge." });
    router.refresh();
  }

  const field = (name, label, props = {}, hint) => (
    <div className="field">
      <label className="label" htmlFor={`${uid}-${name}`}>
        {label}
      </label>
      {props.multiline ? (
        <textarea id={`${uid}-${name}`} className="input" rows={4} value={v[name]} onChange={set(name)} maxLength={props.max} aria-invalid={errors[name] ? "true" : undefined} disabled={busy} />
      ) : (
        <input id={`${uid}-${name}`} className="input" value={v[name]} onChange={set(name)} maxLength={props.max} placeholder={props.placeholder} aria-invalid={errors[name] ? "true" : undefined} disabled={busy} />
      )}
      {hint ? <p className="field-hint">{hint}</p> : null}
      {errors[name] ? <p className="field-error">{errors[name]}</p> : null}
    </div>
  );

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <PhotoControl name={v.name} image={image} ready={photosReady} />
      <div className={styles.grid}>
        {field("name", "Display name", { max: 60 })}
        {field("title", "Designation", { max: 60, placeholder: "Co-founder" }, "Shown next to your name on posts and comments, with an Admin badge.")}
      </div>
      {field("about", "Short bio (optional)", { multiline: true, max: 400 })}
      {field("linkedin", "LinkedIn (optional)", { max: 300, placeholder: "linkedin.com/in/your-name" })}
      <FormAlert alert={alert} />
      <div className={styles.buttons}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
