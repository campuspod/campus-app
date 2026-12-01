"use client";

import { useId, useState } from "react";
import { postJson } from "@/lib/client/api";
import { confirmDialog } from "@/lib/client/dialog";
import { FormAlert } from "@/components/auth/fields";
import { formatDateTime } from "@/lib/shared/format";
import styles from "./data.module.scss";

/** F29: export, learning-data deletion and account-deletion request (recent sign-in required). */
export function DataControls({ deletion: initial }) {
  const uid = useId();
  const [deletion, setDeletion] = useState(initial);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  async function download() {
    setBusy(true);
    setAlert(null);
    try {
      const res = await fetch("/api/account/data", { credentials: "same-origin" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setAlert({ tone: "error", message: body?.error?.message || "Couldn't prepare your export. Please try again." });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") || "")?.[1] || "campus-pod-data.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setAlert({ tone: "info", message: "Your data file has been downloaded." });
    } catch {
      setAlert({ tone: "error", message: "You appear to be offline. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  async function act(action, extra = {}) {
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/account/data", { action, ...extra });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    if (res.data.status) setDeletion(res.data.status);
    if (action === "delete_learning") {
      const n = Object.values(res.data.deleted).reduce((a, b) => a + b, 0);
      setConfirm("");
      setAlert({ tone: "info", message: `Deleted ${n} record${n === 1 ? "" : "s"} of learning and placement data.` });
    }
  }

  async function deleteLearning(e) {
    e.preventDefault();
    if (confirm !== "DELETE") return setAlert({ tone: "error", message: "Type DELETE to confirm." });
    const ok = await confirmDialog({
      title: "Delete learning and placement data?",
      message: "This permanently removes your revision answers, study plan, eligibility details, application tracking and interview sessions. It can't be undone.",
      confirmLabel: "Delete permanently",
      tone: "danger",
    });
    if (ok) act("delete_learning", { confirm });
  }

  return (
    <div className={styles.stack}>
      <FormAlert alert={alert} />
      <section className={styles.card} aria-labelledby={`${uid}-ex`}>
        <h2 id={`${uid}-ex`} className={styles.title}>
          Download my data
        </h2>
        <p className={styles.muted}>A JSON file of your profile, posts, quiz and DSA records, learning, revision, plan, applications, interviews, registrations and notifications. Messages aren&apos;t included yet.</p>
        <div>
          <button type="button" className="btn btn-outline" onClick={download} disabled={busy}>
            Download my data
          </button>
        </div>
      </section>

      <section className={styles.card} aria-labelledby={`${uid}-dl`}>
        <h2 id={`${uid}-dl`} className={styles.title}>
          Delete my learning and placement data
        </h2>
        <p className={styles.muted}>Removes revision answers, your study plan, eligibility details, application tracking and interview sessions right away. Quiz and DSA records stay because rankings use them; they go with account deletion.</p>
        <form onSubmit={deleteLearning} className={styles.inline}>
          <label className="label" htmlFor={`${uid}-confirm`}>
            Type DELETE to confirm
          </label>
          <input id={`${uid}-confirm`} className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" disabled={busy} />
          <button type="submit" className="btn btn-outline" disabled={busy}>
            Delete data
          </button>
        </form>
      </section>

      <section className={styles.card} aria-labelledby={`${uid}-acc`}>
        <h2 id={`${uid}-acc`} className={styles.title}>
          Delete my account
        </h2>
        {deletion.pending ? (
          <>
            <p className={styles.muted} role="status">
              Deletion requested {formatDateTime(deletion.requestedAt)}. The Campus Pod team will complete it and confirm by email.
            </p>
            <div>
              <button type="button" className="btn btn-ghost" onClick={() => act("cancel_deletion")} disabled={busy}>
                Cancel request
              </button>
            </div>
          </>
        ) : (
          <>
            <p className={styles.muted}>
              The Campus Pod team reviews and completes deletion. It isn&apos;t instant. Some records may have to be kept for a limited time where the law requires it, and backups expire on their own schedule.
            </p>
            <div>
              <button type="button" className="btn btn-outline" onClick={() => act("request_deletion")} disabled={busy}>
                Request account deletion
              </button>
            </div>
          </>
        )}
      </section>
      <p className={styles.muted}>Export and deletion need a recent sign-in (within 15 minutes). If you see a sign-in message, sign out, sign in again and retry.</p>
    </div>
  );
}
