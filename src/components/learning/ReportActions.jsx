"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./learning.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

export function DeleteAnalysis({ id, compact = false }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  async function run() {
    if (!(await confirmDialog({ title: "Delete this analysis?", message: "This can't be undone. Your résumé versions stay saved.", confirmLabel: "Delete", tone: "danger" }))) return;
    setBusy(true);
    const res = await postJson(`/api/learning/analyses/${id}`, { action: "delete" });
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    if (compact) router.refresh();
    else router.push("/learning");
  }
  return (
    <>
      <button type="button" className={compact ? styles.iconBtn : "btn btn-ghost btn-sm"} onClick={run} disabled={busy} aria-label={compact ? "Delete this analysis" : undefined}>
        <Icon name="trash" size={compact ? 18 : 16} />
        {compact ? null : busy ? "Deleting…" : "Delete analysis"}
      </button>
      <FormAlert alert={alert} />
    </>
  );
}

/** "I already know this" — switches the skill to a documenting focus. */
export function KnowsToggle({ id, skill, label, initial }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    const next = !on;
    setOn(next);
    setBusy(true);
    const res = await postJson(`/api/learning/analyses/${id}`, { action: "knows", skill, value: next });
    setBusy(false);
    if (!res.ok) setOn(!next);
    else router.refresh();
  }
  return (
    <label className={styles.knows}>
      <input type="checkbox" checked={on} onChange={toggle} disabled={busy} />
      <span>I already know {label}</span>
    </label>
  );
}
