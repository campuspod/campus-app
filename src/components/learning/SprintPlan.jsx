"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { CONFIDENCE } from "@/lib/shared/sprint-config";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./learning.module.scss";

const KIND = { quiz: "Quiz Hub", dsa: "Company DSA", curated: "Campus Pod task", show: "Show it", deliverable: "Deliverable" };

function stateLabel(t) {
  if (t.state === "done") {
    if (t.result?.via === "quiz") return `Done · ${t.result.score}/${t.result.total}${t.result.weak ? " (weak)" : ""}`;
    if (t.result?.via === "judge") return "Done · accepted";
    if (t.result?.via === "local") return "Done · practised locally, not ranked";
    if (t.result?.via === "evidence") return "Done · evidence saved";
    return "Done · self-reported";
  }
  if (t.state === "skipped") return "Skipped for now";
  if (t.result?.weak) return "Not passed yet";
  return "To do";
}

function TaskFocus({ sprint, task, isNext, onMessage }) {
  const router = useRouter();
  const uid = useId();
  const headRef = useRef(null);
  const [note, setNote] = useState(task.note || "");
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  const confidence = task.skill ? sprint.confidence[task.skill] : null;

  useEffect(() => {
    if (window.location.hash === "#sprint-task") headRef.current?.focus();
  }, [task.id]);

  async function act(op, extra = {}) {
    setBusy(op);
    setAlert(null);
    const res = await postJson("/api/learning/sprint", { action: "task", sprintId: sprint.id, taskId: task.id, op, ...extra });
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    if (op === "done" || op === "skip" || op === "more") {
      // The panel moves to the next task; the plan keeps the explanation visible.
      onMessage(res.data.message || "");
      router.replace(res.data.next ? `/learning?task=${res.data.next}#sprint-task` : "/learning#sprint-task", { scroll: false });
    }
    router.refresh();
  }

  const selfReport = task.kind === "curated" || task.kind === "show";
  const open = task.state !== "done";
  return (
    <section id="sprint-task" className={styles.taskFocus} aria-labelledby={`${uid}-t`} data-state={task.state}>
      <p className={styles.taskEyebrow}>
        {isNext ? "Next up" : `Day ${task.day}`} · {KIND[task.kind]} · about {task.minutes} min
        {task.carriedFrom ? ` · moved from Day ${task.carriedFrom}` : ""}
        {task.followUp ? " · follow-up" : ""}
      </p>
      <h3 id={`${uid}-t`} ref={headRef} tabIndex={-1} className={styles.taskTitle}>
        {task.title}
      </h3>
      <p className={styles.taskWhy}>
        <strong>Why this:</strong> {task.reason}
      </p>
      <p className={styles.taskPicked}>
        <Icon name="flag" size={16} /> {task.missingNote || task.pickedBy}
      </p>
      {task.steps ? (
        <ol className={styles.steps}>
          {task.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      ) : null}
      {task.doneWhen ? <p className={styles.note}>Done when: {task.doneWhen}</p> : null}
      {task.kind === "show" ? <p className={styles.note}>Add a link (repository, notebook, certificate) or 2–3 sentences on where you used this skill. It stays private to you.</p> : null}
      {task.kind === "dsa" ? (
        <p className={styles.note}>This completes from an accepted submission, or when all sample tests pass in Local practice (counted as practice, not ranked).</p>
      ) : null}
      {task.kind === "quiz" ? <p className={styles.note}>This completes when you submit the quiz. A score under 60% adds one follow-up task on the same skill.</p> : null}
      <p className={styles.taskState}>Status: {stateLabel(task)}</p>

      <FormAlert alert={alert} />
      {task.kind === "deliverable" ? (
        <div className={styles.taskActions}>
          <Link href="/learning/sprint/deliverable" className="btn btn-primary">
            Open the deliverable <Icon name="arrow" size={18} />
          </Link>
        </div>
      ) : open ? (
        <>
          {selfReport ? (
            <div className="field">
              <label className="label" htmlFor={`${uid}-note`}>
                {task.kind === "show" ? "Link or short note" : "Your notes"} <span className={styles.optional}>(optional, private)</span>
              </label>
              <textarea id={`${uid}-note`} className="input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          ) : null}
          <div className={styles.taskActions}>
            {task.kind === "quiz" || task.kind === "dsa" ? (
              <Link href={task.href} className="btn btn-primary">
                {task.kind === "quiz" ? "Start quiz" : "Open problem"} <Icon name="arrow" size={18} />
              </Link>
            ) : (
              <button type="button" className="btn btn-primary" disabled={Boolean(busy)} onClick={() => act("done", note.trim() ? { note: note.trim() } : {})}>
                {busy === "done" ? "Saving…" : "Mark done"}
              </button>
            )}
            {task.state === "todo" ? (
              <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => act("skip")} aria-describedby={`${uid}-skip`}>
                Skip for now
              </button>
            ) : null}
            <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => act("more")} aria-describedby={`${uid}-more`}>
              I need more practice
            </button>
          </div>
          <ul className={styles.explain}>
            {task.state === "todo" ? <li id={`${uid}-skip`}>Skip for now: this task moves behind your other practice and comes back before the deliverable.</li> : null}
            <li id={`${uid}-more`}>I need more practice: an easier task on {task.skillLabel} is added next; then this one comes back.</li>
          </ul>
        </>
      ) : null}

      {task.skill && task.state === "done" ? (
        <fieldset className={styles.confidence}>
          <legend>How confident do you feel about {task.skillLabel}? (just for you)</legend>
          <div className={styles.segmented}>
            {CONFIDENCE.map((c) => (
              <label key={c.value} className={styles.segOption} data-checked={confidence === c.value || undefined}>
                <input type="radio" name={`${uid}-conf`} className="visually-hidden" checked={confidence === c.value} onChange={() => act("confidence", { confidence: c.value })} />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </section>
  );
}

export function SprintPlan({ sprint, focusId, rules }) {
  const router = useRouter();
  const [ending, setEnding] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [flash, setFlash] = useState("");
  const focus = sprint.tasks.find((t) => t.id === focusId) || sprint.next;
  const days = Array.from({ length: 7 }, (_, i) => ({ day: i + 1, tasks: sprint.tasks.filter((t) => t.day === i + 1) }));

  async function end() {
    setEnding(true);
    const res = await postJson("/api/learning/sprint", { action: "end", sprintId: sprint.id });
    setEnding(false);
    if (res.ok) {
      router.replace("/learning");
      router.refresh();
    }
  }

  return (
    <section className={styles.sprint} aria-labelledby="sprint-title">
      <div className={styles.sprintHead}>
        <h2 id="sprint-title" className={styles.sprintTitle}>
          <Icon name="rocket" size={24} /> {sprint.roleLabel} sprint · Day {sprint.today} of 7
        </h2>
        <p className={styles.sprintMeta}>
          {sprint.budgetMin} min a day · {sprint.counts.done}/{sprint.counts.total} practice tasks done
          {sprint.counts.done !== sprint.counts.verified ? ` (${sprint.counts.verified} verified by quiz or judge)` : ""}
          {sprint.activity.localRuns ? ` · ${sprint.activity.localRuns} local practice ${sprint.activity.localRuns === 1 ? "run" : "runs"}` : ""}
        </p>
        <p className={styles.source}>
          <Icon name="doc" size={16} /> Based on: {sprint.source.label}
        </p>
      </div>

      <div className={styles.sprintGrid}>
        <div className={styles.focusCol}>
          {flash ? (
            <p className={styles.flash} role="status">
              <Icon name="check" size={16} /> {flash}
            </p>
          ) : null}
          {focus ? <TaskFocus key={focus.id} sprint={sprint} task={focus} isNext={focus.id === sprint.next?.id} onMessage={setFlash} /> : null}
        </div>

        <div className={styles.planCol}>
          <ol className={styles.plan} aria-label="Your 7-day plan">
            {days.map((d) => (
              <li key={d.day} className={styles.planDay} data-today={d.day === sprint.today || undefined}>
                <p className={styles.planDayHead}>
                  Day {d.day}
                  {d.day === sprint.today ? <span className={styles.todayTag}>Today</span> : null}
                </p>
                {d.tasks.length ? (
                  <ul>
                    {d.tasks.map((t) => (
                      <li key={t.id}>
                        <Link href={`/learning?task=${t.id}#sprint-task`} scroll={false} className={styles.planTask} data-state={t.state} aria-current={t.id === focus?.id ? "true" : undefined}>
                          <Icon name={t.state === "done" ? "check" : t.state === "skipped" ? "arrow" : t.kind === "deliverable" ? "trophy" : "clock"} size={18} />
                          <span>
                            {t.title}
                            <small>
                              {KIND[t.kind]} · {stateLabel(t)}
                              {t.carriedFrom ? ` · from Day ${t.carriedFrom}` : ""}
                            </small>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.note}>Nothing left here — your earlier tasks are done or moved to today.</p>
                )}
              </li>
            ))}
          </ol>
          <details className={styles.rules}>
            <summary>How tasks are picked</summary>
            <ul>
              <li>Days 1–6 each cover one role skill, in the order shown under “Based on”. Skills you said you know always keep a Show-it day; the lowest-priority practice skill makes room.</li>
              <li>First choice: an open Quiz Hub quiz on that skill that fits your daily time. Next: a Company DSA problem at a fitting difficulty (10 min: none; 20 min: easy; 30 min: up to medium). Otherwise a short Campus Pod task, and the page says nothing published fits yet.</li>
              {rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>If you miss a day, unfinished tasks move to today. Finished work never moves.</li>
              <li>Quiz scores and accepted submissions are verified. Local practice and “Mark done” are counted as practice only, never for rankings or rewards.</li>
            </ul>
          </details>
          {confirmEnd ? (
            <p className={styles.endRow} role="group" aria-label="Confirm ending the sprint">
              End this sprint? Your progress stays in your history.{" "}
              <button type="button" className="btn btn-outline btn-sm" onClick={end} disabled={ending}>
                {ending ? "Ending…" : "Yes, end it"}
              </button>{" "}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmEnd(false)}>
                Keep going
              </button>
            </p>
          ) : (
            <p className={styles.endRow}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmEnd(true)}>
                End sprint
              </button>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
