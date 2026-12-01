"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { FormAlert } from "@/components/auth/fields";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "./AdminForms.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

/** Assign faculty (college dashboard access) to exactly one approved college. */
export function FacultyManager({ faculty, colleges }) {
  const router = useRouter();
  const uid = useId();
  const [email, setEmail] = useState("");
  const [collegeId, setCollegeId] = useState(colleges[0]?.id || "");
  const [error, setError] = useState("");
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  async function send(action, targetEmail) {
    setAlert(null);
    setError("");
    if (action === "grant") {
      const msg = rules.email(targetEmail);
      if (msg) {
        setError(msg);
        return;
      }
    } else if (!(await confirmDialog({ title: "Remove faculty access?", message: `${targetEmail} will lose access to the college dashboard.`, confirmLabel: "Remove access", tone: "danger" }))) return;
    setBusy(true);
    const res = await postJson("/api/admin/roles", { action, role: "faculty", email: targetEmail, ...(action === "grant" ? { collegeId } : {}) });
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    if (action === "grant") setEmail("");
    setAlert({ tone: "info", message: action === "grant" ? `Faculty access granted${res.data.college ? ` for ${res.data.college}` : ""}.` : "Faculty access removed." });
    router.refresh();
  }

  if (!colleges.length) return <StatePanel variant="empty" title="No approved colleges" body="Approve a college before assigning faculty." />;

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
          <label className="label" htmlFor={`${uid}-email`}>Faculty account email</label>
          <input id={`${uid}-email`} className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${uid}-err` : undefined} />
          {error ? <p id={`${uid}-err`} className="field-error">{error}</p> : null}
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-college`}>College</label>
          <select id={`${uid}-college`} className="input" value={collegeId} onChange={(e) => setCollegeId(e.target.value)}>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Make faculty"}
        </button>
      </form>
      <FormAlert alert={alert} />
      {faculty.length ? (
        <ul className={styles.roleList}>
          {faculty.map((f) => (
            <li key={f.id}>
              <span>
                <strong>{f.name || "No name yet"}</strong>
                <span className={styles.status}>
                  {f.email} · {f.college}
                </span>
              </span>
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => send("revoke", f.email)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <StatePanel variant="empty" title="No faculty yet" body="Faculty see their own college's dashboard only." />
      )}
    </div>
  );
}
