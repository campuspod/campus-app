"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import { GapActions } from "./ReportTools";
import styles from "./learning.module.scss";

/** One learning module: meaning, why, lesson, worked example, hands-on task, checkpoint. */
export function ModuleView({ module: m, label, why, analysisId, draft, initialProgress }) {
  const uid = useId();
  const [progress, setProgress] = useState(initialProgress);
  const [answers, setAnswers] = useState(() => m.checkpoint.map(() => null));
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);

  async function act(body) {
    setBusy(body.action);
    setAlert(null);
    const res = await postJson(`/api/learning/modules/${m.skill}`, body);
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return null;
    }
    setProgress(res.data);
    return res.data;
  }

  useEffect(() => {
    // Opening the module records that the lesson was viewed (progress only; nothing is scored).
    void postJson(`/api/learning/modules/${m.skill}`, { action: "open", section: "lesson" });
  }, [m.skill]);

  const results = progress.checkpoint?.results || [];
  const graded = results.length === m.checkpoint.length;

  return (
    <div className={styles.module}>
      <p className={styles.moduleProgress} role="status">
        <Icon name={progress.completed ? "check" : "clock"} size={16} />
        {progress.completed
          ? "Module complete — task done and checkpoint passed."
          : `${progress.taskDone ? "Task done" : "Task not done yet"} · ${progress.checkpoint ? `checkpoint ${progress.checkpoint.correct}/${progress.checkpoint.total}${progress.checkpoint.passed ? " (passed)" : ""}` : "checkpoint not tried"}`}
      </p>

      <section className={styles.step} aria-labelledby={`${uid}-meaning`}>
        <h2 id={`${uid}-meaning`} className={styles.stepTitle}>
          What {label} means
        </h2>
        <p>{m.meaning}</p>
        <h3 className={styles.h3}>Why this role needs it</h3>
        <p>{why}</p>
      </section>

      <section className={styles.step} aria-labelledby={`${uid}-lesson`}>
        <h2 id={`${uid}-lesson`} className={styles.stepTitle}>
          Short lesson
        </h2>
        {m.lesson.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <h3 className={styles.h3}>Worked example: {m.example.title}</h3>
        <pre className={styles.code}>
          <code>{m.example.body}</code>
        </pre>
      </section>

      <section className={styles.step} aria-labelledby={`${uid}-task`}>
        <h2 id={`${uid}-task`} className={styles.stepTitle}>
          Hands-on task
        </h2>
        <ol className={styles.steps}>
          {m.task.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        <p className={styles.note}>Done when: {m.task.doneWhen}</p>
        {progress.taskDone ? (
          <p className={styles.doneTag}>
            <Icon name="check" size={14} /> You marked this task done
          </p>
        ) : (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => act({ action: "task" })} disabled={Boolean(busy)}>
            {busy === "task" ? "Saving…" : "I've finished this task"}
          </button>
        )}
      </section>

      <form
        className={styles.step}
        aria-labelledby={`${uid}-cp`}
        onSubmit={(e) => {
          e.preventDefault();
          if (answers.some((x) => x === null)) {
            setAlert({ tone: "error", message: "Answer every question first." });
            return;
          }
          void act({ action: "checkpoint", answers });
        }}
      >
        <h2 id={`${uid}-cp`} className={styles.stepTitle}>
          Checkpoint
        </h2>
        <p className={styles.muted}>Pass with 2 of 3. Explanations appear after you check. This isn&apos;t ranked.</p>
        {m.checkpoint.map((q, i) => (
          <fieldset key={i} className={styles.cpQ} data-result={graded ? (results[i].correct ? "right" : "wrong") : undefined}>
            <legend>
              {i + 1}. {q.q}
            </legend>
            {q.options.map((o, j) => (
              <label key={j} className={styles.cpOption}>
                <input type="radio" name={`${uid}-q${i}`} checked={answers[i] === j} onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))} /> {o}
              </label>
            ))}
            {graded ? (
              <p className={styles.cpExplain}>
                <strong>{results[i].correct ? "Correct." : `Answer: ${q.options[results[i].answer]}.`}</strong> {results[i].explanation}
              </p>
            ) : null}
          </fieldset>
        ))}
        <FormAlert alert={alert} />
        <div className={styles.recActions}>
          <button type="submit" className="btn btn-primary btn-sm" disabled={Boolean(busy)}>
            {busy === "checkpoint" ? "Checking…" : graded ? "Check again" : "Check answers"}
          </button>
          <Link href={`/practice?skill=${m.skill}`} className="btn btn-outline btn-sm">
            Practise questions
          </Link>
        </div>
      </form>

      {progress.completed ? (
        <section className={styles.step} aria-labelledby={`${uid}-ev`}>
          <h2 id={`${uid}-ev`} className={styles.stepTitle}>
            Add evidence from your task
          </h2>
          <p className={styles.muted}>If you really finished the task, describe it. Your answers become a résumé bullet — nothing else is added.</p>
          <GapActions skill={m.skill} label={label} hasModule analysisId={analysisId} initialDraft={draft} prefillFromModule inModule />
        </section>
      ) : null}
    </div>
  );
}
