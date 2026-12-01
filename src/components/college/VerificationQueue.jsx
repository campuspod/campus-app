"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { formatDateTime } from "@/lib/shared/format";
import styles from "./placement.module.scss";

function Request({ r, onDone }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  async function decide(decision) {
    if (note.trim().length < 5) return setAlert({ tone: "error", message: "Add a short evidence note (at least 5 characters)." });
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/college/placement", { action: "decide", applicationId: r.id, decision, note: note.trim() });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    onDone();
  }

  return (
    <li className={styles.request}>
      <p className={styles.reqTitle}>
        {r.student} · {r.title}
        {r.organization ? ` (${r.organization})` : ""}
      </p>
      <p className={styles.muted}>
        Stage to verify: <strong>{r.stageLabel}</strong> · requested {formatDateTime(r.requestedAt)}
      </p>
      <label className="label" htmlFor={`note-${r.id}`}>
        Evidence note
      </label>
      <input id={`note-${r.id}`} className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Offer letter seen on 12 Dec" disabled={busy} />
      <FormAlert alert={alert} />
      <div className={styles.buttons}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => decide("verify")} disabled={busy}>
          Verify
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => decide("decline")} disabled={busy}>
          Decline
        </button>
      </div>
    </li>
  );
}

/** F28: verification requests from this college's students only. */
export function VerificationQueue({ requests }) {
  const router = useRouter();
  if (!requests.length) return <p className={styles.muted}>No verification requests right now.</p>;
  return (
    <ul className={styles.requests}>
      {requests.map((r) => (
        <Request key={r.id} r={r} onDone={() => router.refresh()} />
      ))}
    </ul>
  );
}
