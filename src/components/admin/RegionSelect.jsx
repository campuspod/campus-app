"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { REGIONS } from "@/lib/shared/regions";
import { FormAlert } from "@/components/auth/fields";
import styles from "./CollegeDecision.module.scss";

export function RegionSelect({ collegeId, region }) {
  const router = useRouter();
  const uid = useId();
  const [value, setValue] = useState(region || "");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  async function save(e) {
    e.preventDefault();
    if (!value) return;
    setBusy(true);
    setAlert(null);
    const res = await postJson(`/api/admin/colleges/${collegeId}`, { region: value });
    setBusy(false);
    setAlert(res.ok ? { tone: "info", message: "Region saved." } : { tone: res.tone, message: res.message });
    if (res.ok) router.refresh();
  }
  return (
    <form className={styles.form} onSubmit={save}>
      <div className={styles.buttons}>
        <label htmlFor={`${uid}-r`} className="label">
          Region
        </label>
        <select id={`${uid}-r`} className="input" value={value} onChange={(e) => setValue(e.target.value)}>
          <option value="">Not set</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-outline btn-sm" disabled={busy || !value || value === region}>
          {busy ? "Saving…" : "Save region"}
        </button>
      </div>
      <FormAlert alert={alert} />
    </form>
  );
}
