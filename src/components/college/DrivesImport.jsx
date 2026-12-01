"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./placement.module.scss";

/** F28: paste/upload CSV → preview every row → import all-or-nothing. */
export function DrivesImport({ columns }) {
  const uid = useId();
  const router = useRouter();
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  async function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 200_000) return setAlert({ tone: "error", message: "That file is over 200 KB. Split it into smaller imports." });
    setCsv(await f.text());
    setPreview(null);
  }

  async function run(action) {
    if (!csv.trim()) return setAlert({ tone: "error", message: "Paste or upload a CSV first." });
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/college/placement", { action, csv });
    setBusy(false);
    if (!res.ok) {
      return setAlert({ tone: res.tone, message: res.message });
    }
    if (action === "preview") return setPreview(res.data);
    setAlert({ tone: "info", message: `Imported ${res.data.imported} drive${res.data.imported === 1 ? "" : "s"} for your college.` });
    setCsv("");
    setPreview(null);
    router.refresh();
  }

  const bad = preview ? preview.rows.filter((r) => r.errors.length).length : 0;

  return (
    <div className={styles.importer}>
      <p className={styles.muted}>
        Columns: <code>{columns.join(", ")}</code>. The first 10 are required. <code>apply_by</code> is India time: <code>2026-12-20</code> (23:59) or <code>2026-12-20 17:00</code>. Branches use keys like <code>cse, it, ece</code>.
      </p>
      <div className="field">
        <label className="label" htmlFor={`${uid}-file`}>
          CSV file
        </label>
        <input id={`${uid}-file`} type="file" accept=".csv,text/csv" onChange={onFile} disabled={busy} />
      </div>
      <div className="field">
        <label className="label" htmlFor={`${uid}-csv`}>
          Or paste CSV
        </label>
        <textarea
          id={`${uid}-csv`}
          className="input"
          rows={6}
          value={csv}
          onChange={(e) => {
            setCsv(e.target.value);
            setPreview(null);
          }}
          disabled={busy}
          spellCheck={false}
        />
      </div>
      <FormAlert alert={alert} />
      <div className={styles.buttons}>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => run("preview")} disabled={busy}>
          Preview
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => run("import")} disabled={busy || !preview?.ok}>
          Import {preview?.ok ? `${preview.count} drive${preview.count === 1 ? "" : "s"}` : ""}
        </button>
      </div>
      {preview ? (
        <div className={styles.preview}>
          <p className={styles.muted} role="status">
            {preview.count} row{preview.count === 1 ? "" : "s"} checked · {bad ? `${bad} with errors (nothing is imported until every row is valid)` : "all valid"}
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Line</th>
                  <th scope="col">External id</th>
                  <th scope="col">Title</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.line} data-bad={r.errors.length ? true : undefined}>
                    <td>{r.line}</td>
                    <td>{r.externalId}</td>
                    <td>{r.title}</td>
                    <td>{r.errors.length ? r.errors.join(" ") : "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
