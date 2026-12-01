"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { formatDateTime } from "@/lib/shared/format";
import { ANCHORS, ANSWER_MAX, RUBRIC, ROUNDS } from "@/lib/shared/interview";
import styles from "./interview.module.scss";

/** Start form: round + optional skill (only skills with published questions). */
export function InterviewStart({ skillsByRound, counts }) {
  const uid = useId();
  const router = useRouter();
  const first = ROUNDS.find((r) => counts[r.value]) || ROUNDS[0];
  const [round, setRound] = useState(first.value);
  const [skill, setSkill] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  async function start(e) {
    e.preventDefault();
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/interview", { action: "start", round, skill: skill || null });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    router.refresh();
  }

  return (
    <form className={styles.start} onSubmit={start}>
      <div className="field">
        <label className="label" htmlFor={`${uid}-round`}>
          Round
        </label>
        <select
          id={`${uid}-round`}
          className="input"
          value={round}
          onChange={(e) => {
            setRound(e.target.value);
            setSkill("");
          }}
          disabled={busy}
        >
          {ROUNDS.map((r) => (
            <option key={r.value} value={r.value} disabled={!counts[r.value]}>
              {r.label} {counts[r.value] ? `(${counts[r.value]} questions)` : "(none yet)"}
            </option>
          ))}
        </select>
      </div>
      {skillsByRound[round]?.length ? (
        <div className="field">
          <label className="label" htmlFor={`${uid}-skill`}>
            Skill (optional)
          </label>
          <select id={`${uid}-skill`} className="input" value={skill} onChange={(e) => setSkill(e.target.value)} disabled={busy}>
            <option value="">Any skill</option>
            {skillsByRound[round].map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <FormAlert alert={alert} />
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy || !counts[round]}>
          {busy ? "Starting…" : "Start practice round"}
        </button>
      </div>
    </form>
  );
}

/** Answer → submit → self-score with the anchored rubric → action list. */
export function InterviewSession({ session: initial }) {
  const uid = useId();
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [answers, setAnswers] = useState(() => Object.fromEntries(initial.questions.map((q) => [q.id, { main: q.answer.main, followUp: q.answer.followUp }])));
  const [ratings, setRatings] = useState(() => Object.fromEntries(initial.questions.map((q) => [q.id, q.rating || {}])));
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const timers = useRef({});
  const started = s.status === "started";

  const latest = useRef(answers);
  latest.current = answers;

  function edit(qid, part, value) {
    setAnswers((a) => ({ ...a, [qid]: { ...a[qid], [part]: value } }));
    clearTimeout(timers.current[qid]);
    // Autosave ~1 s after typing stops; submit always sends every answer anyway.
    timers.current[qid] = setTimeout(() => {
      const a = latest.current[qid];
      postJson("/api/interview", { action: "answer", sessionId: s.id, questionId: qid, main: a.main, followUp: a.followUp });
    }, 1200);
  }

  async function submit() {
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/interview", { action: "submit", sessionId: s.id, answers });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setS(res.data.session);
  }

  async function rate(e) {
    e.preventDefault();
    const missing = s.questions.some((q) => s.dimensions.some((d) => typeof ratings[q.id]?.[d] !== "number"));
    if (missing) return setAlert({ tone: "error", message: "Score every dimension for every question." });
    setBusy(true);
    setAlert(null);
    const clean = Object.fromEntries(s.questions.map((q) => [q.id, Object.fromEntries(s.dimensions.map((d) => [d, ratings[q.id][d]]))]));
    const res = await postJson("/api/interview", { action: "rate", sessionId: s.id, ratings: clean });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setS(res.data.session);
    router.refresh();
  }

  return (
    <div className={styles.session}>
      <p className={styles.meta}>
        {s.round === "hr" ? "HR" : "Technical"} round · {started ? `Suggested finish by ${formatDateTime(s.deadline)}` : `Submitted ${formatDateTime(s.submittedAt)}`}
        {s.late ? " · after the suggested time" : ""}
      </p>
      <ol className={styles.questions}>
        {s.questions.map((q, i) => (
          <li key={q.id} className={styles.card}>
            <h3 className={styles.q}>
              {i + 1}. {q.title}
            </h3>
            {started ? (
              <>
                <label className="label" htmlFor={`${uid}-${q.id}-m`}>
                  Your answer
                </label>
                <textarea id={`${uid}-${q.id}-m`} className="input" rows={6} maxLength={ANSWER_MAX} value={answers[q.id].main} onChange={(e) => edit(q.id, "main", e.target.value)} />
                {q.followUp ? (
                  <>
                    <label className="label" htmlFor={`${uid}-${q.id}-f`}>
                      Follow-up: {q.followUp}
                    </label>
                    <textarea id={`${uid}-${q.id}-f`} className="input" rows={3} maxLength={ANSWER_MAX} value={answers[q.id].followUp} onChange={(e) => edit(q.id, "followUp", e.target.value)} />
                  </>
                ) : null}
              </>
            ) : (
              <>
                <p className={styles.label}>Your answer</p>
                <p className={styles.answer}>{q.answer.main || "No answer written."}</p>
                {q.followUp ? (
                  <>
                    <p className={styles.label}>Follow-up: {q.followUp}</p>
                    <p className={styles.answer}>{q.answer.followUp || "No answer written."}</p>
                  </>
                ) : null}
                <p className={styles.label}>Key points a complete answer covers</p>
                <ul className={styles.points}>
                  {q.keyPoints.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {q.modelAnswer ? (
                  <details>
                    <summary>Model answer</summary>
                    <p className={styles.answer}>{q.modelAnswer}</p>
                  </details>
                ) : null}
                <fieldset className={styles.rubric} disabled={busy || s.status === "self_scored"}>
                  <legend className={styles.label}>Score yourself (0–4)</legend>
                  {RUBRIC.filter((d) => s.dimensions.includes(d.key)).map((d) => (
                    <div key={d.key} className={styles.dim}>
                      <span id={`${uid}-${q.id}-${d.key}`} className={styles.dimLabel}>
                        {d.label}
                      </span>
                      <div role="radiogroup" aria-labelledby={`${uid}-${q.id}-${d.key}`} className={styles.scale}>
                        {ANCHORS.map((a, n) => (
                          <label key={a} className={styles.score} title={a}>
                            <input
                              type="radio"
                              name={`${q.id}-${d.key}`}
                              checked={ratings[q.id]?.[d.key] === n}
                              onChange={() => setRatings((r) => ({ ...r, [q.id]: { ...r[q.id], [d.key]: n } }))}
                            />
                            <span>
                              {n} <span className={styles.anchor}>{a}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </fieldset>
              </>
            )}
          </li>
        ))}
      </ol>
      <FormAlert alert={alert} />
      {started ? (
        <button type="button" className="btn btn-primary" onClick={submit} disabled={busy}>
          {busy ? "Submitting…" : "Submit answers"}
        </button>
      ) : s.status === "submitted" ? (
        <form onSubmit={rate}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save my scores"}
          </button>
        </form>
      ) : (
        <section className={styles.card} aria-labelledby={`${uid}-next`}>
          <h3 id={`${uid}-next`} className={styles.q}>
            Next steps
          </h3>
          {s.actions.length ? (
            <ul className={styles.points}>
              {s.actions.map((a) => (
                <li key={a.dimension + (a.href || "")}>
                  <strong>{a.dimension}:</strong> {a.text} {a.href ? <Link href={a.href}>Practise this skill</Link> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.meta}>You scored 3 or more everywhere. Try a harder round or another skill.</p>
          )}
          <p className={styles.meta}>Scores are self-assessed. They don&apos;t change your skill levels and are never shared.</p>
        </section>
      )}
    </div>
  );
}
