/**
 * F24 PodRecall — pure due-queue logic over F23 evidence events (kit baseline intervals, not FSRS).
 */
import { canonical, reviewSchedule } from "./mastery";

export const DAILY_CAP = 20;
const DAY = 86_400_000;

/** Per item: schedule from its scored independent events (quiz questions, DSA problems, recalls). */
export function itemSchedules(events) {
  const { events: list } = canonical(events);
  const byItem = new Map();
  for (const e of list) {
    if (e.mode !== "independent" || e.correct === null || e.correct === undefined) continue;
    if (!e.item.startsWith("quiz:") && !e.item.startsWith("dsa:")) continue;
    if (!byItem.has(e.item)) byItem.set(e.item, []);
    byItem.get(e.item).push(e);
  }
  return [...byItem.entries()].map(([item, scored]) => {
    const { streak, due } = reviewSchedule(scored);
    const last = scored[scored.length - 1];
    return { item, skill: last.skill, due, streak, last: last.at, lastCorrect: last.correct };
  });
}

/** Due items (oldest first, capped), the overflow count, this week's upcoming count and the next due time. */
export function revisionQueue(schedules, now = new Date(), cap = DAILY_CAP) {
  const due = schedules.filter((s) => s.due && s.due <= now).sort((a, b) => a.due - b.due || (a.item < b.item ? -1 : 1));
  const later = schedules.filter((s) => s.due && s.due > now).sort((a, b) => a.due - b.due);
  return {
    due: due.slice(0, cap),
    waiting: Math.max(0, due.length - cap),
    upcomingWeek: later.filter((s) => s.due - now <= 7 * DAY).length,
    nextDue: later[0]?.due || null,
    total: schedules.length,
  };
}

/** "quiz:<quizId>:<qid>" | "dsa:<problemId>" → parts, or null. */
export function parseItem(item) {
  const m = /^quiz:([a-f0-9]{24}):([a-z0-9-]{1,40})$/i.exec(item || "");
  if (m) return { kind: "quiz", quizId: m[1], qid: m[2] };
  const d = /^dsa:([a-f0-9]{24})$/.exec(item || "");
  if (d) return { kind: "dsa", problemId: d[1] };
  return null;
}
