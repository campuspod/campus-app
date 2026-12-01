"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./opportunities.module.scss";

/** F26: self-reported eligibility details. Every field is optional; blank stays "unknown". */
export function EligibilityForm({ initial, branches }) {
  const uid = useId();
  const router = useRouter();
  const [v, setV] = useState({
    cgpa: initial.cgpa ?? "",
    batch: initial.batch ?? "",
    branch: initial.branch ?? "",
    backlogs: initial.backlogs ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/opportunities", { action: "details", values: v });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setAlert({ tone: "info", message: "Saved. Eligibility on each posting now uses these details." });
    router.refresh();
  }

  return (
    <form className={styles.detailsForm} onSubmit={submit} noValidate>
      <div className={styles.detailsGrid}>
        <div className="field">
          <label className="label" htmlFor={`${uid}-cgpa`}>
            CGPA (out of 10)
          </label>
          <input id={`${uid}-cgpa`} className="input" type="number" min={0} max={10} step={0.01} value={v.cgpa} onChange={set("cgpa")} disabled={busy} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-batch`}>
            Graduation year
          </label>
          <input id={`${uid}-batch`} className="input" type="number" min={2000} max={2100} value={v.batch} onChange={set("batch")} disabled={busy} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-branch`}>
            Branch
          </label>
          <select id={`${uid}-branch`} className="input" value={v.branch} onChange={set("branch")} disabled={busy}>
            <option value="">Not given</option>
            {branches.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`${uid}-bl`}>
            Active backlogs
          </label>
          <input id={`${uid}-bl`} className="input" type="number" min={0} max={50} step={1} value={v.backlogs} onChange={set("backlogs")} disabled={busy} />
        </div>
      </div>
      <p className={styles.sourceNote}>Only you see these. Blank fields keep a posting&apos;s eligibility as “unknown”. Campus Pod never blocks you from applying.</p>
      <FormAlert alert={alert} />
      <div>
        <button type="submit" className="btn btn-outline" disabled={busy}>
          {busy ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}
