/**
 * F25 PodPlan — deterministic daily planner (MVP Kit v1.1, docs/03_LEARNING_ENGINE.md "Planner").
 * Pure: inputs are the student's settings, F23 skill mastery and F24 review schedules.
 * Priority = 4·due + 3·gap + 2·drive + 2·remediation + 1·coverage (drive = 0 until opportunities
 * carry verified skill requirements). Stable tie-break by task id. Never exceeds the day's minutes.
 */
import { ROLE_TEMPLATES } from "./role-templates";
import { moduleFor } from "./learning-modules";
import { skillByKey } from "./skills";
import { BKT, localDay } from "./mastery";

export const PLAN_LANGUAGES = [
  { value: "java", label: "Java" },
  { value: "python", label: "Python" },
  { value: "cpp", label: "C++" },
  { value: "javascript", label: "JavaScript" },
];
export const PLAN_TRACKS = [
  { value: "internship", label: "Internship" },
  { value: "job", label: "Full-time job" },
];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const CONSENT_VERSION = "plan-v1";
export const MINUTES = { quizRecall: 2, dsaRecall: 25, learn: 20, practice: 15, assess: 30 };
export const QUOTA = { revision: 0.3, learn: 0.5, assess: 0.2 };
const DAY = 86_400_000;
const DONE_STATES = new Set(["demonstrated", "retained"]);

export const templateByKey = (key) => ROLE_TEMPLATES.find((t) => t.key === key) || null;

/** Goal skills for a template + track: required first, then preferred. */
export function goalSkills(goal) {
  const t = templateByKey(goal?.template);
  if (!t) return [];
  const spec = t[goal.track === "job" ? "job" : "internship"];
  return [...spec.required.map((key) => ({ key, level: "required" })), ...spec.preferred.map((key) => ({ key, level: "preferred" }))].filter((s) => skillByKey(s.key));
}

export const priorityOf = (f) => 4 * (f.due ? 1 : 0) + 3 * (f.gap || 0) + 2 * (f.drive ? 1 : 0) + 2 * (f.remediation ? 1 : 0) + (f.coverage ? 1 : 0);

const label = (k) => skillByKey(k)?.label || k;
const round2 = (n) => Math.round(n * 100) / 100;

/** Candidate tasks with reasons. `skills` = F23 rows; `schedules` = F24 item schedules. */
export function candidates({ goal, skills, schedules, now = new Date() }) {
  const bySkill = new Map(skills.map((s) => [s.key, s]));
  const gapOf = (k) => {
    const s = bySkill.get(k);
    return s && s.status !== "unknown" ? round2(1 - s.p) : round2(1 - BKT.prior);
  };
  const out = [];

  // Revision: due items (one per DSA problem, one grouped quiz-recall task).
  const due = schedules.filter((s) => s.due && s.due <= now);
  const quizDue = due.filter((s) => s.item.startsWith("quiz:"));
  if (quizDue.length) {
    const n = Math.min(quizDue.length, 20);
    const g = Math.max(...quizDue.map((s) => gapOf(s.skill)));
    out.push({
      id: "rev:quiz",
      kind: "revision",
      title: `Recall ${n} quiz question${n === 1 ? "" : "s"}`,
      href: "/revision",
      minutes: n * MINUTES.quizRecall,
      reason: "Due for review: answering from memory keeps it from fading.",
      flags: { due: true, gap: g },
    });
  }
  for (const s of due.filter((x) => x.item.startsWith("dsa:"))) {
    out.push({
      id: `rev:${s.item}`,
      kind: "revision",
      title: `Re-solve a ${label(s.skill)} problem`,
      href: `/dsa/${s.item.slice(4)}`,
      minutes: MINUTES.dsaRecall,
      reason: s.lastCorrect ? "Due for review: solve it again without looking." : "Not accepted last time; it's due again.",
      flags: { due: true, gap: gapOf(s.skill) },
    });
  }

  // Goal-role skills that aren't demonstrated yet.
  for (const { key, level } of goalSkills(goal)) {
    const s = bySkill.get(key);
    const status = s?.status || "unknown";
    if (DONE_STATES.has(status)) continue;
    const gap = gapOf(key);
    const mistakes = s ? Object.values(s.mistakes || {}).reduce((a, b) => a + b, 0) : 0;
    const remediation = status === "emerging" || mistakes >= 2;
    const coverage = status === "unknown";
    const why =
      status === "unknown"
        ? `No evidence yet for ${label(key)}, which your goal role lists as ${level}.`
        : status === "emerging"
          ? `Emerging in ${label(key)}${mistakes >= 2 ? ` (${mistakes} DSA mistakes)` : ""}; strengthen it before testing again.`
          : `Developing in ${label(key)}; more independent practice moves it forward.`;
    if (moduleFor(key) && (status === "unknown" || status === "emerging")) {
      out.push({ id: `learn:${key}`, kind: "learn", title: `Learn: ${label(key)}`, href: `/learning/modules/${key}`, minutes: MINUTES.learn, reason: why, flags: { gap, remediation, coverage } });
    }
    out.push({ id: `practice:${key}`, kind: "learn", title: `Practice: ${label(key)}`, href: `/practice?skill=${key}`, minutes: MINUTES.practice, reason: why, flags: { gap, remediation, coverage } });
    if (skillByKey(key)?.kind === "dsa") {
      out.push({
        id: `assess:${key}`,
        kind: "assess",
        title: `Solve a new ${label(key)} problem on your own`,
        href: "/dsa",
        minutes: MINUTES.assess,
        reason: `An unseen problem, solved without hints, is the evidence that counts for ${label(key)}.`,
        flags: { gap, coverage },
      });
    }
  }
  return out.map((c) => ({ ...c, priority: round2(priorityOf(c.flags)) }));
}

const byPriority = (a, b) => b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Quota fill (revision 30% when due, learn 50%, assessment 20%), then redistribute leftover minutes. */
export function selectTasks(cands, budget, keep = []) {
  const chosen = [...keep];
  const used = new Set(keep.map((t) => t.id));
  let left = budget - keep.reduce((n, t) => n + t.minutes, 0);
  const pool = cands.filter((c) => !used.has(c.id)).sort(byPriority);
  const hasRevision = pool.some((c) => c.kind === "revision");
  const quota = { revision: hasRevision ? QUOTA.revision : 0, learn: QUOTA.learn, assess: QUOTA.assess };
  if (!hasRevision) quota.learn += QUOTA.revision;
  for (const kind of ["revision", "learn", "assess"]) {
    let room = Math.min(left, Math.floor(budget * quota[kind]));
    for (const c of pool) {
      if (c.kind !== kind || used.has(c.id) || c.minutes > room) continue;
      chosen.push(c);
      used.add(c.id);
      room -= c.minutes;
      left -= c.minutes;
    }
  }
  for (const c of pool) {
    if (used.has(c.id) || c.minutes > left) continue;
    chosen.push(c);
    used.add(c.id);
    left -= c.minutes;
  }
  return chosen.sort((a, b) => (a.doneAt ? 0 : 1) - (b.doneAt ? 0 : 1) || byPriority(a, b));
}

/** Today's plan for these settings and evidence. */
export function buildPlan({ settings, skills, schedules, now = new Date(), keep = [], carriedIds = [] }) {
  const weekday = new Date(`${localDay(now)}T12:00:00+05:30`).getUTCDay();
  if (!settings.days.includes(weekday)) return { tasks: keep, budget: settings.dailyMinutes, restDay: true };
  const carried = new Set(carriedIds);
  const tasks = selectTasks(candidates({ goal: settings.goal, skills, schedules, now }), settings.dailyMinutes, keep).map((t) => ({
    id: t.id,
    kind: t.kind,
    title: t.title,
    href: t.href,
    minutes: t.minutes,
    reason: t.reason,
    priority: t.priority,
    carried: Boolean(t.carried || (carried.has(t.id) && !t.doneAt)),
    doneAt: t.doneAt || null,
  }));
  return { tasks, budget: settings.dailyMinutes, restDay: false };
}

/** Available study days from today (inclusive) up to the deadline (inclusive). */
export function studyDaysUntil(settings, deadline, now = new Date()) {
  let n = 0;
  const start = new Date(`${localDay(now)}T12:00:00+05:30`);
  for (let t = start.getTime(); t <= deadline.getTime() + DAY / 2; t += DAY) if (settings.days.includes(new Date(t).getUTCDay())) n += 1;
  return n;
}

const skillMinutes = (key) => (moduleFor(key) ? MINUTES.learn : 0) + MINUTES.practice + (skillByKey(key)?.kind === "dsa" ? MINUTES.assess : 0);

/** Rough coverage check against the target date (a warning, never a guarantee). */
export function deadlineCheck({ settings, skills, now = new Date() }) {
  if (!settings.deadline) return null;
  const deadline = new Date(settings.deadline);
  const bySkill = new Map(skills.map((s) => [s.key, s]));
  const open = goalSkills(settings.goal).filter((g) => !DONE_STATES.has(bySkill.get(g.key)?.status));
  const neededMin = open.reduce((n, g) => n + skillMinutes(g.key), 0);
  const requiredOnlyMin = open.filter((g) => g.level === "required").reduce((n, g) => n + skillMinutes(g.key), 0);
  const days = studyDaysUntil(settings, deadline, now);
  const availableMin = days * settings.dailyMinutes;
  return { feasible: neededMin <= availableMin, neededMin, requiredOnlyMin, availableMin, days, openSkills: open.length };
}

/** Next 7 local days: available?, reviews coming due that day. */
export function weekView(settings, schedules, now = new Date()) {
  const start = new Date(`${localDay(now)}T00:00:00+05:30`).getTime();
  return Array.from({ length: 7 }, (_, i) => {
    const from = start + i * DAY;
    const day = new Date(from + DAY / 2);
    const reviews = schedules.filter((s) => s.due && (i === 0 ? s.due.getTime() < from + DAY : s.due.getTime() >= from && s.due.getTime() < from + DAY)).length;
    return { day: localDay(day), weekday: WEEKDAYS[day.getUTCDay()], available: settings.days.includes(day.getUTCDay()), reviews };
  });
}
