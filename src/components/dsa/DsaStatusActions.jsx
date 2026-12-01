"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./dsa.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

export function DsaStatusActions({ problemId, status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  async function run(action, confirm) {
    if (!(await confirmDialog({ title: "Please confirm", message: confirm, confirmLabel: action === "archive" ? "Archive" : "Publish", tone: action === "archive" ? "danger" : "default" }))) return;
    setBusy(true);
    setAlert(null);
    const res = await postJson(`/api/admin/dsa/${problemId}`, { action });
    setBusy(false);
    if (!res.ok) setAlert({ tone: res.tone, message: res.message });
    else router.refresh();
  }
  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        {status === "draft" ? (
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => run("publish", "Publish this problem? Its tests can't be edited afterwards.")}>
            Publish problem
          </button>
        ) : null}
        {status !== "archived" ? (
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run("archive", "Archive this problem? It leaves the practice list.")}>
            Archive
          </button>
        ) : null}
      </div>
      <FormAlert alert={alert} />
    </div>
  );
}
