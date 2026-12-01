"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { DSA_DIFFICULTIES, DSA_LANGUAGES } from "@/lib/shared/dsa-options";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import o from "@/components/hackathons/organizer.module.scss";
import styles from "./dsa.module.scss";

const BLANK = {
  title: "",
  topic: "",
  difficulty: "easy",
  tags: "",
  companies: "",
  statement: "",
  constraints: "",
  examples: [{ input: "", output: "", explanation: "" }],
  languages: ["java", "python", "cpp", "javascript"],
  timeLimitMs: "2000",
  sampleTests: [{ input: "", output: "" }],
  hiddenTests: [{ input: "", output: "" }],
};

function Pairs({ label, items, onChange, max, min, withExplanation, help }) {
  const uid = useId();
  return (
    <section className={o.block} aria-labelledby={`${uid}-t`}>
      <h2 id={`${uid}-t`} className={o.blockTitle}>
        {label} <span className={o.muted}>· {items.length}</span>
      </h2>
      {help ? <p className={o.muted}>{help}</p> : null}
      {items.map((it, i) => (
        <div key={i} className={styles.pair}>
          <div className="field">
            <label className="label" htmlFor={`${uid}-${i}-in`}>Input</label>
            <textarea id={`${uid}-${i}-in`} className={`input ${styles.mono}`} rows={3} value={it.input} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, input: e.target.value } : x)))} />
          </div>
          <div className="field">
            <label className="label" htmlFor={`${uid}-${i}-out`}>Expected output</label>
            <textarea id={`${uid}-${i}-out`} className={`input ${styles.mono}`} rows={3} value={it.output} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, output: e.target.value } : x)))} />
          </div>
          <button type="button" className={o.iconBtn} disabled={items.length <= min} aria-label={`Remove ${label.toLowerCase()} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Icon name="trash" size={20} />
          </button>
          {withExplanation ? (
            <div className={`field ${styles.pairWide}`}>
              <label className="label" htmlFor={`${uid}-${i}-ex`}>Explanation (optional)</label>
              <input id={`${uid}-${i}-ex`} className="input" value={it.explanation} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, explanation: e.target.value } : x)))} />
            </div>
          ) : null}
        </div>
      ))}
      {items.length < max ? (
        <button type="button" className={o.addBtn} onClick={() => onChange([...items, withExplanation ? { input: "", output: "", explanation: "" } : { input: "", output: "" }])}>
          <Icon name="plus" size={18} /> Add
        </button>
      ) : null}
    </section>
  );
}

export function DsaForm({ initial, problemId, version }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState(() => (initial ? { ...initial, tags: (initial.tags || []).join(", "), companies: initial.companies.join(", "), timeLimitMs: String(initial.timeLimitMs) } : BLANK));
  const [alert, setAlert] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const setList = (k) => (list) => setV((s) => ({ ...s, [k]: list }));

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const values = {
      ...v,
      companies: v.companies.split(",").map((c) => c.trim()).filter(Boolean),
      tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean),
      timeLimitMs: Number(v.timeLimitMs),
    };
    const found = {};
    if (values.title.trim().length < 3) found.title = "Add a title.";
    if (values.topic.trim().length < 2) found.topic = "Add a topic.";
    if (values.statement.trim().length < 10) found.statement = "Describe the problem.";
    if (!values.languages.length) found.languages = "Allow at least one language.";
    if (!values.hiddenTests.length || values.hiddenTests.some((t) => !t.output.trim())) found.hiddenTests = "Every hidden test needs an expected output.";
    setErrors(found);
    if (Object.keys(found).length) {
      setAlert({ tone: "error", message: "Check the highlighted fields." });
      return;
    }
    setBusy(true);
    const res = problemId ? await postJson(`/api/admin/dsa/${problemId}`, { action: "update", version, values }) : await postJson("/api/admin/dsa", { values });
    if (res.ok) {
      router.push(res.data.next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (res.fields) setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, m]) => [k.replace(/^values\./, "").split(".")[0], m])));
    setAlert({ tone: res.tone, message: res.message });
  }

  const id = (k) => `${uid}-${k}`;
  const err = (k) => (errors[k] ? <p className="field-error">{errors[k]}</p> : null);

  return (
    <form className={o.formCard} onSubmit={submit} noValidate>
      <div className={o.grid2}>
        <div className="field">
          <label className="label" htmlFor={id("title")}>Title</label>
          <input id={id("title")} className="input" value={v.title} onChange={set("title")} maxLength={100} />
          {err("title")}
        </div>
        <div className="field">
          <label className="label" htmlFor={id("topic")}>Topic</label>
          <input id={id("topic")} className="input" value={v.topic} onChange={set("topic")} maxLength={40} placeholder="e.g. Sliding window" />
          {err("topic")}
        </div>
        <div className="field">
          <label className="label" htmlFor={id("diff")}>Difficulty</label>
          <select id={id("diff")} className="input" value={v.difficulty} onChange={set("difficulty")}>
            {DSA_DIFFICULTIES.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={id("tl")}>Time limit (ms)</label>
          <input id={id("tl")} className="input" type="number" min={500} max={10000} step={100} value={v.timeLimitMs} onChange={set("timeLimitMs")} />
        </div>
        <div className={`field ${o.full}`}>
          <label className="label" htmlFor={id("tags")}>Skill tags (optional, comma separated)</label>
          <input id={id("tags")} className="input" value={v.tags} onChange={set("tags")} maxLength={300} placeholder="e.g. Hashing, Arrays, Dynamic programming" />
          <p className="field-hint">Used by Personalized Learning to recommend this problem for matching skill gaps.</p>
        </div>
        <div className={`field ${o.full}`}>
          <label className="label" htmlFor={id("co")}>Company tracks (comma separated, optional)</label>
          <input id={id("co")} className="input" value={v.companies} onChange={set("companies")} placeholder="Company names this problem is practice for" />
          <p className="field-hint">Tracks appear on the practice page only for published problems.</p>
        </div>
        <div className={`field ${o.full}`}>
          <label className="label" htmlFor={id("st")}>Problem statement</label>
          <textarea id={id("st")} className="input" rows={6} value={v.statement} onChange={set("statement")} maxLength={6000} />
          {err("statement")}
        </div>
        <div className={`field ${o.full}`}>
          <label className="label" htmlFor={id("cn")}>Constraints (optional)</label>
          <textarea id={id("cn")} className={`input ${styles.mono}`} rows={3} value={v.constraints} onChange={set("constraints")} maxLength={2000} />
        </div>
        <fieldset className={`${o.full} ${styles.langs}`}>
          <legend className="label">Allowed languages</legend>
          {DSA_LANGUAGES.map((l) => (
            <label key={l.value}>
              <input type="checkbox" checked={v.languages.includes(l.value)} onChange={(e) => setV((s) => ({ ...s, languages: e.target.checked ? [...s.languages, l.value] : s.languages.filter((x) => x !== l.value) }))} /> {l.label}
            </label>
          ))}
          {err("languages")}
        </fieldset>
      </div>
      <Pairs label="Examples" items={v.examples} onChange={setList("examples")} min={1} max={3} withExplanation help="Shown in the problem statement." />
      <Pairs label="Sample tests" items={v.sampleTests} onChange={setList("sampleTests")} min={0} max={5} help="Visible to students; used by “Run sample tests”." />
      <Pairs label="Hidden tests" items={v.hiddenTests} onChange={setList("hiddenTests")} min={1} max={50} help="Never sent to the browser. Only the pass count is shown to students." />
      {err("hiddenTests")}
      <FormAlert alert={alert} />
      <div className={o.actions}>
        <Link href={problemId ? `/admin/dsa/${problemId}` : "/admin/dsa"} className="btn btn-outline">Cancel</Link>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : problemId ? "Save draft" : "Create draft"}</button>
      </div>
    </form>
  );
}
