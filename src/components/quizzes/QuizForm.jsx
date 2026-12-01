"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/hackathons/organizer.module.scss";
import q from "./quiz.module.scss";

let seq = 0;
const newId = (p) => `${p}${Date.now().toString(36)}${(seq += 1)}`;
const blankQuestion = () => ({ id: newId("q"), prompt: "", options: [{ id: "a", text: "" }, { id: "b", text: "" }], correctOptionId: "a", explanation: "" });
const BLANK = { title: "", topic: "", tags: "", kind: "daily", durationMin: "5", opensAt: "", closesAt: "", questions: [blankQuestion()] };

function toLocal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const toIso = (v) => (v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toISOString() : "");
const LETTERS = "abcdef";

function validate(v) {
  const e = {};
  if (v.title.trim().length < 3) e.title = "Add a title.";
  if (v.topic.trim().length < 2) e.topic = "Add a topic.";
  const d = Number(v.durationMin);
  if (!(Number.isInteger(d) && d >= 1 && d <= 180)) e.durationMin = "1–180 minutes.";
  if (!toIso(v.opensAt)) e.opensAt = "Pick a date and time.";
  if (!toIso(v.closesAt)) e.closesAt = "Pick a date and time.";
  else if (toIso(v.opensAt) && toIso(v.closesAt) <= toIso(v.opensAt)) e.closesAt = "Close must be after open.";
  v.questions.forEach((x, i) => {
    if (x.prompt.trim().length < 3) e[`questions.${i}.prompt`] = "Write the question.";
    if (x.options.some((o) => !o.text.trim())) e[`questions.${i}.options`] = "Fill in every option or remove it.";
  });
  return e;
}

export function QuizForm({ initial, quizId, version }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState(() => (initial ? { ...initial, tags: (initial.tags || []).join(", "), opensAt: toLocal(initial.opensAt), closesAt: toLocal(initial.closesAt) } : BLANK));
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const setQ = (i, patch) => setV((s) => ({ ...s, questions: s.questions.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const found = validate(v);
    setErrors(found);
    if (Object.keys(found).length) {
      setAlert({ tone: "error", message: "Check the highlighted fields." });
      return;
    }
    const values = { ...v, tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean), durationMin: Number(v.durationMin), opensAt: toIso(v.opensAt), closesAt: toIso(v.closesAt) };
    setBusy(true);
    const res = quizId ? await postJson(`/api/admin/quizzes/${quizId}`, { action: "update", version, values }) : await postJson("/api/admin/quizzes", { values });
    if (res.ok) {
      router.push(res.data.next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (res.fields) setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, m]) => [k.replace(/^values\./, ""), m])));
    setAlert({ tone: res.tone, message: res.message });
  }

  const id = (k) => `${uid}-${k}`;
  const err = (k) => (errors[k] ? <p className="field-error">{errors[k]}</p> : null);

  return (
    <form className={styles.formCard} onSubmit={submit} noValidate>
      <div className={styles.grid2}>
        <div className="field">
          <label className="label" htmlFor={id("title")}>Title</label>
          <input id={id("title")} className="input" value={v.title} onChange={set("title")} maxLength={80} aria-invalid={errors.title ? "true" : undefined} />
          {err("title")}
        </div>
        <div className="field">
          <label className="label" htmlFor={id("topic")}>Topic</label>
          <input id={id("topic")} className="input" value={v.topic} onChange={set("topic")} maxLength={60} placeholder="e.g. Data structures" aria-invalid={errors.topic ? "true" : undefined} />
          {err("topic")}
        </div>
        <div className={`field ${styles.full}`}>
          <label className="label" htmlFor={id("tags")}>Skill tags (optional, comma separated)</label>
          <input id={id("tags")} className="input" value={v.tags} onChange={set("tags")} maxLength={300} placeholder="e.g. SQL joins, Hashing, REST APIs" />
          <p className="field-hint">Used by Personalized Learning to recommend this quiz for matching skill gaps.</p>
        </div>
        <div className="field">
          <label className="label" htmlFor={id("kind")}>Type</label>
          <select id={id("kind")} className="input" value={v.kind} onChange={set("kind")}>
            <option value="daily">Daily quiz</option>
            <option value="weekly">Weekly quiz</option>
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={id("dur")}>Time limit (minutes)</label>
          <input id={id("dur")} className="input" type="number" min={1} max={180} value={v.durationMin} onChange={set("durationMin")} aria-invalid={errors.durationMin ? "true" : undefined} />
          {err("durationMin")}
        </div>
        <div className="field">
          <label className="label" htmlFor={id("open")}>Opens</label>
          <input id={id("open")} className="input" type="datetime-local" value={v.opensAt} onChange={set("opensAt")} aria-invalid={errors.opensAt ? "true" : undefined} />
          {err("opensAt")}
        </div>
        <div className="field">
          <label className="label" htmlFor={id("close")}>Closes</label>
          <input id={id("close")} className="input" type="datetime-local" value={v.closesAt} onChange={set("closesAt")} aria-invalid={errors.closesAt ? "true" : undefined} />
          {err("closesAt")}
        </div>
      </div>

      <section className={styles.block} aria-labelledby={id("qs")}>
        <h2 id={id("qs")} className={styles.blockTitle}>
          Questions <span className={styles.muted}>· {v.questions.length}</span>
        </h2>
        {v.questions.map((x, i) => (
          <fieldset key={x.id} className={q.editQuestion}>
            <legend className={q.qNo}>Question {i + 1}</legend>
            <div className="field">
              <label className="visually-hidden" htmlFor={id(`p${i}`)}>Question {i + 1}</label>
              <textarea id={id(`p${i}`)} className="input" rows={2} maxLength={500} value={x.prompt} onChange={(e) => setQ(i, { prompt: e.target.value })} placeholder="Write the question" aria-invalid={errors[`questions.${i}.prompt`] ? "true" : undefined} />
              {err(`questions.${i}.prompt`)}
            </div>
            <div className={q.optionList} role="radiogroup" aria-label={`Correct answer for question ${i + 1}`}>
              {x.options.map((o, oi) => (
                <div key={o.id} className={q.optionRow}>
                  <input type="radio" name={id(`c${i}`)} checked={x.correctOptionId === o.id} onChange={() => setQ(i, { correctOptionId: o.id })} aria-label={`Mark option ${o.id.toUpperCase()} correct`} />
                  <label className="visually-hidden" htmlFor={id(`o${i}${oi}`)}>Option {o.id.toUpperCase()}</label>
                  <input id={id(`o${i}${oi}`)} className="input" value={o.text} maxLength={200} placeholder={`Option ${o.id.toUpperCase()}`} onChange={(e) => setQ(i, { options: x.options.map((y, k) => (k === oi ? { ...y, text: e.target.value } : y)) })} />
                  <button
                    type="button"
                    className={styles.iconBtn}
                    disabled={x.options.length <= 2}
                    aria-label={`Remove option ${o.id.toUpperCase()}`}
                    onClick={() => {
                      const options = x.options.filter((_, k) => k !== oi);
                      setQ(i, { options, correctOptionId: options.some((y) => y.id === x.correctOptionId) ? x.correctOptionId : options[0].id });
                    }}
                  >
                    <Icon name="x" size={18} />
                  </button>
                </div>
              ))}
              {err(`questions.${i}.options`)}
              {x.options.length < 6 ? (
                <button type="button" className={styles.addBtn} onClick={() => setQ(i, { options: [...x.options, { id: LETTERS.split("").find((l) => !x.options.some((o) => o.id === l)), text: "" }] })}>
                  <Icon name="plus" size={16} /> Add option
                </button>
              ) : null}
            </div>
            <div className="field">
              <label className="label" htmlFor={id(`e${i}`)}>Explanation (shown after submitting)</label>
              <input id={id(`e${i}`)} className="input" maxLength={500} value={x.explanation} onChange={(e) => setQ(i, { explanation: e.target.value })} />
            </div>
            <button type="button" className="btn btn-ghost btn-sm" disabled={v.questions.length <= 1} onClick={() => setV((s) => ({ ...s, questions: s.questions.filter((_, j) => j !== i) }))}>
              <Icon name="trash" size={16} /> Remove question
            </button>
          </fieldset>
        ))}
        <button type="button" className={styles.addBtn} onClick={() => setV((s) => ({ ...s, questions: [...s.questions, blankQuestion()] }))} disabled={v.questions.length >= 30}>
          <Icon name="plus" size={18} /> Add question
        </button>
      </section>

      <FormAlert alert={alert} />
      <div className={styles.actions}>
        <Link href={quizId ? `/admin/quizzes/${quizId}` : "/admin/quizzes"} className="btn btn-outline">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : quizId ? "Save draft" : "Create draft"}
        </button>
      </div>
    </form>
  );
}
