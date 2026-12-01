"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./organizer.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

/** One organizer action button (publish, round move, approve, publish results…). */
export function ActionButton({ hackathonId, body, label, busyLabel, variant = "primary", confirm, icon, disabled, block }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  async function run() {
    if (confirm && !(await confirmDialog({ title: "Please confirm", message: confirm, confirmLabel: label }))) return;
    setBusy(true);
    setAlert(null);
    const res = await postJson(`/api/organizer/hackathons/${hackathonId}`, body);
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    router.refresh();
  }
  return (
    <span className={block ? styles.blockAction : styles.action}>
      <button type="button" className={`btn btn-${variant} btn-sm ${block ? "btn-block" : ""}`} onClick={run} disabled={busy || disabled}>
        {icon ? <Icon name={icon} size={18} /> : null}
        {busy ? busyLabel || "Working…" : label}
      </button>
      <FormAlert alert={alert} />
    </span>
  );
}

export function AssignJudge({ hackathonId }) {
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const msg = rules.email(email);
    setError(msg || "");
    if (msg) return;
    setBusy(true);
    const res = await postJson(`/api/organizer/hackathons/${hackathonId}`, { action: "addJudge", email: email.trim() });
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setEmail("");
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button type="button" className={`btn btn-outline btn-block ${styles.assign}`} onClick={() => setOpen(true)}>
        <Icon name="userPlus" size={20} /> Assign judges
      </button>
    );
  }
  return (
    <form className={styles.judgeForm} onSubmit={submit} noValidate>
      <div className="field">
        <label className="label" htmlFor={`${uid}-email`}>
          Judge's account email
        </label>
        <input id={`${uid}-email`} className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${uid}-err` : `${uid}-hint`} />
        {error ? (
          <p id={`${uid}-err`} className="field-error">
            {error}
          </p>
        ) : (
          <p id={`${uid}-hint`} className="field-hint">
            They need an account. Members of registered teams can't judge.
          </p>
        )}
      </div>
      <FormAlert alert={alert} />
      <div className={styles.inline}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Assigning…" : "Assign judge"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
