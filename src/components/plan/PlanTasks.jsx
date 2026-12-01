"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { confirmDialog } from "@/lib/client/dialog";
import { FormAlert } from "@/components/auth/fields";
import styles from "./plan.module.scss";

const KIND = { revision: "Revision", learn: "Learn & practice", assess: "Assessment" };

/** F25 today's tasks: tick done (engagement only), rebuild, stop planning. */
export function PlanTasks({ plan }) {
  const router = useRouter();
  const [tasks, setTasks] = useState(plan.tasks);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const total = tasks.reduce((n, t) => n + t.minutes, 0);
  const done = tasks.filter((t) => t.doneAt).length;

  async function tick(t, value) {
    setTasks((xs) => xs.map((x) => (x.id === t.id ? { ...x, doneAt: value ? new Date().toISOString() : null } : x)));
    const res = await postJson("/api/plan", { action: "done", taskId: t.id, done: value });
    if (!res.ok) {
      setTasks((xs) => xs.map((x) => (x.id === t.id ? { ...x, doneAt: t.doneAt } : x)));
      setAlert({ tone: res.tone, message: res.message });
    }
  }

  async function act(action) {
    if (action === "stop") {
      const ok = await confirmDialog({ title: "Stop planning?", message: "This deletes your plan settings and every plan. Your quiz, DSA and revision records stay.", confirmLabel: "Stop and delete plan", tone: "danger" });
      if (!ok) return;
    }
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/plan", { action });
    setBusy(false);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    if (res.data?.plan) setTasks(res.data.plan.tasks);
    router.refresh();
  }

  return (
    <div className={styles.tasksWrap}>
      <p className={styles.summary} aria-live="polite">
        {done} of {tasks.length} done · {total} of {plan.budget} minutes planned · version {plan.version}
      </p>
      <ul className={styles.tasks}>
        {tasks.map((t) => (
          <li key={t.id} className={styles.task} data-done={t.doneAt ? true : undefined}>
            <input type="checkbox" id={`task-${t.id}`} checked={Boolean(t.doneAt)} onChange={(e) => tick(t, e.target.checked)} aria-describedby={`why-${t.id}`} />
            <div className={styles.taskBody}>
              <label htmlFor={`task-${t.id}`} className={styles.taskTitle}>
                {t.title}
              </label>
              <p className={styles.taskMeta}>
                <span className={styles.kind}>{KIND[t.kind] || t.kind}</span> {t.minutes} min
                {t.carried ? <span className={styles.carried}>Carried over</span> : null}
              </p>
              <p id={`why-${t.id}`} className={styles.reason}>
                {t.reason}
              </p>
            </div>
            <Link href={t.href} className="btn btn-outline btn-sm">
              Open
            </Link>
          </li>
        ))}
      </ul>
      <p className={styles.hint}>Ticking a task tracks your plan only. Your skill levels change only from scored quizzes, DSA submissions and revision answers.</p>
      <FormAlert alert={alert} />
      <div className={styles.actions}>
        <button type="button" className="btn btn-outline" onClick={() => act("replan")} disabled={busy}>
          Rebuild today&apos;s plan
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => act("stop")} disabled={busy}>
          Stop planning
        </button>
      </div>
    </div>
  );
}
