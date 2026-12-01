"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { confirmDialog } from "@/lib/client/dialog";
import { formatDateTime } from "@/lib/shared/format";
import { FormAlert } from "@/components/auth/fields";
import styles from "./FeatureToggles.module.scss";

/** F21: one row per student section; each change is versioned and audited on the server. */
export function FeatureToggles({ features, flags, version, changes, people }) {
  const router = useRouter();
  const [state, setState] = useState({ flags, version, changes });
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);

  async function toggle(f) {
    const enabled = state.flags[f.key] === false;
    if (
      !enabled &&
      !(await confirmDialog({
        title: `Turn off ${f.label}?`,
        message: "Students won't see this section and its actions will be refused until you turn it back on. No data is deleted.",
        confirmLabel: "Turn off",
        tone: "danger",
      }))
    )
      return;
    setBusy(f.key);
    setAlert(null);
    const res = await postJson("/api/admin/features", { key: f.key, enabled, version: state.version });
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setState({ flags: res.data.flags, version: res.data.version, changes: res.data.changes });
    setAlert({ tone: "info", message: `${f.label} is now ${enabled ? "on" : "off"}.` });
    router.refresh();
  }

  return (
    <>
      <FormAlert alert={alert} />
      <ul className={styles.list}>
        {features.map((f) => {
          const on = state.flags[f.key] !== false;
          const change = state.changes?.[f.key];
          return (
            <li key={f.key} className={styles.row}>
              <div className={styles.copy}>
                <h2 className={styles.title}>
                  {f.label}
                  <span className={styles.pill} data-on={on || undefined}>
                    {on ? "On" : "Off"}
                  </span>
                </h2>
                <p className={styles.meta}>Pages: {f.pages.join(", ")}</p>
                {change ? (
                  <p className={styles.meta}>
                    Last changed {formatDateTime(change.at)}
                    {people[change.by] ? ` by ${people[change.by]}` : ""}
                  </p>
                ) : (
                  <p className={styles.meta}>Never changed (on by default)</p>
                )}
              </div>
              <button type="button" className={`btn btn-sm ${on ? "btn-outline" : "btn-primary"}`} disabled={Boolean(busy)} onClick={() => toggle(f)} aria-label={`${on ? "Turn off" : "Turn on"} ${f.label}`}>
                {busy === f.key ? "Saving…" : on ? "Turn off" : "Turn on"}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
