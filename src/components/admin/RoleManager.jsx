"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { FormAlert } from "@/components/auth/fields";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "./AdminForms.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

export function RoleManager({ organizers }) {
  const router = useRouter();
  const uid = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(null);

  async function send(action, target) {
    setAlert(null);
    setError("");
    if (action === "grant") {
      const msg = rules.email(target);
      if (msg) {
        setError(msg);
        return;
      }
    } else if (!(await confirmDialog({ title: "Remove organizer role?", message: `${target} will no longer be able to run hackathons or events.`, confirmLabel: "Remove role", tone: "danger" }))) return;
    setBusy(`${action}:${target}`);
    const res = await postJson("/api/admin/roles", { action, role: "organizer", email: target });
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    if (action === "grant") setEmail("");
    setAlert({ tone: "info", message: action === "grant" ? "Organizer role granted." : "Organizer role removed." });
    router.refresh();
  }

  return (
    <div className={styles.form}>
      <form
        className={styles.inlineForm}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          send("grant", email.trim());
        }}
      >
        <div className="field">
          <label className="label" htmlFor={`${uid}-email`}>
            Account email
          </label>
          <input id={`${uid}-email`} className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${uid}-err` : undefined} />
          {error ? (
            <p id={`${uid}-err`} className="field-error">
              {error}
            </p>
          ) : null}
        </div>
        <button type="submit" className="btn btn-primary" disabled={Boolean(busy)}>
          {busy?.startsWith("grant") ? "Granting…" : "Make organizer"}
        </button>
      </form>
      <FormAlert alert={alert} />
      {organizers.length ? (
        <ul className={styles.roleList}>
          {organizers.map((o) => (
            <li key={o.id}>
              <span>
                <strong>{o.name || "No name yet"}</strong>
                <span className={styles.status}>{o.email}</span>
              </span>
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => send("revoke", o.email)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <StatePanel variant="empty" title="No organizers yet" body="Grant the role to someone who will run a hackathon." />
      )}
    </div>
  );
}
