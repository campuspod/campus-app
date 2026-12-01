"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./quiz.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Start button (no attempt yet). */
export function StartQuiz({ quizId, label = "Start quiz" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  return (
    <div className={styles.stack}>
      <button
        type="button"
        className="btn btn-primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await postJson(`/api/quizzes/${quizId}`, { action: "start" });
          setBusy(false);
          if (!res.ok) setAlert({ tone: res.tone, message: res.message });
          else router.refresh();
        }}
      >
        {busy ? "Starting…" : label}
      </button>
      <FormAlert alert={alert} />
    </div>
  );
}

/** Timed question runner. Answers autosave; the server scores on submit. */
export function QuizRunner({ quizId, questions, deadline, initialAnswers }) {
  const router = useRouter();
  const [answers, setAnswers] = useState(initialAnswers);
  const [left, setLeft] = useState(() => new Date(deadline).getTime() - Date.now());
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const submitted = useRef(false);

  async function submit(auto = false) {
    if (submitted.current) return;
    if (!auto) {
      const missing = questions.length - Object.keys(answers).length;
      if (missing > 0 && !(await confirmDialog({ title: "Submit with unanswered questions?", message: `${missing} ${missing === 1 ? "question is" : "questions are"} unanswered. Unanswered questions score zero.`, confirmLabel: "Submit anyway", cancelLabel: "Keep answering" }))) return;
    }
    submitted.current = true;
    setBusy(true);
    const res = await postJson(`/api/quizzes/${quizId}`, { action: "submit", answers });
    setBusy(false);
    if (!res.ok) {
      submitted.current = false;
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    router.push(`/quizzes/${quizId}/review`);
    router.refresh();
  }

  useEffect(() => {
    const t = setInterval(() => {
      const ms = new Date(deadline).getTime() - Date.now();
      setLeft(ms);
      if (ms <= 0) {
        clearInterval(t);
        submit(true);
      }
    }, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);

  async function choose(questionId, optionId) {
    setAnswers((a) => ({ ...a, [questionId]: optionId }));
    const res = await postJson(`/api/quizzes/${quizId}`, { action: "answer", questionId, optionId });
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      if (res.code === "time_up") {
        router.push(`/quizzes/${quizId}/review`);
        router.refresh();
      }
    }
  }

  const answered = Object.keys(answers).length;
  return (
    <div className={styles.runner}>
      <div className={styles.timerBar} role="timer" aria-live="off">
        <span>
          <Icon name="clock" size={18} /> <strong>{fmt(left)}</strong> left
        </span>
        <span>
          {answered}/{questions.length} answered · saved automatically
        </span>
      </div>
      <ol className={styles.questions}>
        {questions.map((q, i) => (
          <li key={q.id} className={styles.question}>
            <fieldset>
              <legend className={styles.prompt}>
                <span className={styles.qIndex}>{i + 1}</span> {q.prompt}
              </legend>
              <div className={styles.options}>
                {q.options.map((o) => (
                  <label key={o.id} className={styles.option} data-checked={answers[q.id] === o.id || undefined}>
                    <input type="radio" name={q.id} value={o.id} checked={answers[q.id] === o.id} onChange={() => choose(q.id, o.id)} disabled={busy || left <= 0} />
                    <span className={styles.letter}>{o.id.toUpperCase()}</span>
                    <span>{o.text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <FormAlert alert={alert} />
      <div className={styles.submitRow}>
        <Link href="/quizzes" className="btn btn-ghost">
          Save &amp; leave
        </Link>
        <button type="button" className="btn btn-primary" disabled={busy || left <= 0} onClick={() => submit(false)}>
          {busy ? "Submitting…" : "Submit answers"}
        </button>
      </div>
    </div>
  );
}
