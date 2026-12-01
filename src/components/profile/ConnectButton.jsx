"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { Icon } from "@/components/admin/icons";
import styles from "./profile.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

/** Connect / pending / accept-decline / connected controls for another member. */
export function ConnectButton({ userId, initialState, name }) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(action) {
    if (action === "remove" && !(await confirmDialog({ title: "Remove connection?", message: `Remove ${name} from your connections?`, confirmLabel: "Remove", tone: "danger" }))) return;
    setBusy(true);
    setError("");
    const res = await postJson("/api/connections", { action, userId });
    setBusy(false);
    if (res.ok) {
      setState(res.data.state);
      router.refresh();
    } else {
      setError(res.message);
      if (res.status === 409) router.refresh();
    }
  }

  let controls;
  if (state === "none") {
    controls = (
      <button type="button" className={`btn btn-primary ${styles.connect}`} onClick={() => act("request")} disabled={busy}>
        <Icon name="userPlus" size={22} /> {busy ? "Sending…" : "Connect"}
      </button>
    );
  } else if (state === "outgoing") {
    controls = (
      <>
        <span className={styles.connState}>Request sent</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => act("withdraw")} disabled={busy}>
          Withdraw
        </button>
      </>
    );
  } else if (state === "incoming") {
    controls = (
      <>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => act("accept")} disabled={busy}>
          Accept request
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => act("decline")} disabled={busy}>
          Decline
        </button>
      </>
    );
  } else {
    controls = (
      <>
        <span className={styles.connState}>
          <Icon name="check" size={18} /> Connected
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => act("remove")} disabled={busy}>
          Remove
        </button>
      </>
    );
  }
  return (
    <div className={styles.connectBox}>
      <div className={styles.connectRow}>{controls}</div>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
