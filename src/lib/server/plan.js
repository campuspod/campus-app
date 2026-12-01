import "server-only";
import { collectEvidence } from "./mastery";
import { overview, localDay } from "@/lib/shared/mastery";
import { itemSchedules } from "@/lib/shared/revision";
import { buildPlan, CONSENT_VERSION, deadlineCheck, goalSkills, templateByKey, weekView } from "@/lib/shared/planner";

/**
 * F25 PodPlan: plan settings (with explicit consent) and versioned daily plans.
 * Owner-only by query. The client sends only settings, task ids and actions; everything else is
 * recomputed here from the student's own records. Ticking a task is engagement, never mastery.
 */
export class PlanError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const err = (s, c, m) => new PlanError(s, c, m);
const settingsCol = (db) => db.collection("studyPlans");
const plansCol = (db) => db.collection("dailyPlans");

function settingsView(s) {
  if (!s) return null;
  return {
    goal: s.goal,
    goalLabel: templateByKey(s.goal.template)?.label || s.goal.template,
    dailyMinutes: s.dailyMinutes,
    days: s.days,
    deadline: s.deadline ? s.deadline.toISOString().slice(0, 10) : "",
    languages: s.languages || [],
    consentAt: s.consent?.at ? s.consent.at.toISOString() : null,
  };
}

const planView = (p) => p && { day: p.day, version: p.version, budget: p.budget, restDay: p.restDay, cause: p.cause, tasks: p.tasks.map((t) => ({ ...t, doneAt: t.doneAt ? new Date(t.doneAt).toISOString() : null })) };

async function inputs(db, userId) {
  const { events } = await collectEvidence(db, userId);
  return { skills: overview(events).skills, schedules: itemSchedules(events) };
}

async function currentPlan(db, userId, day) {
  return plansCol(db).find({ userId, day }).sort({ version: -1 }).limit(1).next();
}

async function insertPlan(db, doc) {
  try {
    await plansCol(db).insertOne(doc);
    return doc;
  } catch (e) {
    if (e?.code !== 11000) throw e;
    return plansCol(db).findOne({ userId: doc.userId, day: doc.day, version: doc.version });
  }
}

/** Settings + (with consent) today's current plan, generated once per day if missing. */
export async function getPlanPage(db, userId, now = new Date()) {
  userId = String(userId);
  const s = await settingsCol(db).findOne({ userId });
  if (!s?.consent?.at) return { settings: settingsView(s), plan: null, week: [], deadline: null, goalSkills: [] };
  const day = localDay(now);
  const { skills, schedules } = await inputs(db, userId);
  let plan = await currentPlan(db, userId, day);
  if (!plan) {
    const prev = await plansCol(db).find({ userId, day: { $lt: day } }).sort({ day: -1, version: -1 }).limit(1).next();
    const carriedIds = prev ? prev.tasks.filter((t) => !t.doneAt).map((t) => t.id) : [];
    const built = buildPlan({ settings: s, skills, schedules, now, carriedIds });
    plan = await insertPlan(db, { userId, day, version: 1, ...built, cause: carriedIds.length ? "new_day_carry" : "new_day", createdAt: now });
  }
  const bySkill = new Map(skills.map((x) => [x.key, x]));
  return {
    settings: settingsView(s),
    plan: planView(plan),
    week: weekView(s, schedules, now),
    deadline: deadlineCheck({ settings: s, skills, now }),
    goalSkills: goalSkills(s.goal).map((g) => ({ ...g, status: bySkill.get(g.key)?.status || "unknown" })),
  };
}

export async function saveSettings(db, userId, values, now = new Date()) {
  userId = String(userId);
  if (!templateByKey(values.goal.template)) throw err(400, "validation_failed", "Choose a goal role from the list.");
  if (values.deadline && localDay(values.deadline) < localDay(now)) throw err(400, "validation_failed", "The target date can't be in the past.");
  const prev = await settingsCol(db).findOne({ userId }, { projection: { consent: 1 } });
  const doc = {
    goal: values.goal,
    dailyMinutes: values.dailyMinutes,
    days: [...new Set(values.days)].sort(),
    deadline: values.deadline || null,
    languages: values.languages,
    consent: prev?.consent?.at ? prev.consent : { version: CONSENT_VERSION, at: now },
    updatedAt: now,
  };
  await settingsCol(db).updateOne({ userId }, { $set: doc, $setOnInsert: { userId, createdAt: now } }, { upsert: true });
  return replan(db, userId, now, "settings_changed");
}

/** Tick / untick a task on today's current plan version. */
export async function setTaskDone(db, userId, { taskId, done }, now = new Date()) {
  userId = String(userId);
  const plan = await currentPlan(db, userId, localDay(now));
  if (!plan || !plan.tasks.some((t) => t.id === taskId)) throw err(404, "not_found", "That task isn't on today's plan. Reload the page.");
  await plansCol(db).updateOne({ _id: plan._id }, { $set: { "tasks.$[t].doneAt": done ? now : null } }, { arrayFilters: [{ "t.id": taskId }] });
  return { ok: true };
}

/** New version of today's plan from current evidence; finished tasks are kept. */
export async function replan(db, userId, now = new Date(), cause = "student_replan") {
  userId = String(userId);
  const s = await settingsCol(db).findOne({ userId });
  if (!s?.consent?.at) throw err(409, "no_consent", "Set up your plan and give consent first.");
  const day = localDay(now);
  const cur = await currentPlan(db, userId, day);
  const keep = cur ? cur.tasks.filter((t) => t.doneAt) : [];
  const carriedIds = cur ? cur.tasks.filter((t) => t.carried).map((t) => t.id) : [];
  const { skills, schedules } = await inputs(db, userId);
  const built = buildPlan({ settings: s, skills, schedules, now, keep, carriedIds });
  const doc = await insertPlan(db, { userId, day, version: (cur?.version || 0) + 1, ...built, cause, createdAt: now });
  return { plan: planView(doc) };
}

/** Withdraw consent: delete this student's own plan settings and plans (records stay). */
export async function stopPlanning(db, userId) {
  userId = String(userId);
  const [a, b] = await Promise.all([settingsCol(db).deleteMany({ userId }), plansCol(db).deleteMany({ userId })]);
  return { deleted: a.deletedCount + b.deletedCount };
}
