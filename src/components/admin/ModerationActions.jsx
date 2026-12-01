"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./CollegeDecision.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

export function ModerationActions({ postId }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  async function run(action) {
    const msg = action === "remove" ? "Remove this post for everyone?" : "Keep this post and close its reports?";
    if (!(await confirmDialog({ title: action === "remove" ? "Remove this post?" : "Keep this post?", message: msg, confirmLabel: action === "remove" ? "Remove post" : "Keep post", tone: action === "remove" ? "danger" : "default" }))) return;
    setBusy(action);
    setAlert(null);
    const res = await postJson(`/api/admin/reports/${postId}`, { action });
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    router.refresh();
  }
  return (
    <div className={styles.form}>
      <div className={styles.buttons}>
        <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => run("remove")}>
          {busy === "remove" ? "Removing…" : "Remove post"}
        </button>
        <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => run("dismiss")}>
          {busy === "dismiss" ? "Dismissing…" : "Dismiss reports"}
        </button>
      </div>
      <FormAlert alert={alert} />
    </div>
  );
}
