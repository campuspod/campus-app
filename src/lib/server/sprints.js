import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { skillByKey, skillsInText } from "@/lib/shared/skills";
import { DELIVERABLES, SPRINT_DAYS, bulletDraft, curatedFor, roleByKey } from "@/lib/shared/sprint-config";
import { PROFILE_LIMITS } from "@/lib/shared/profile-rules";

/**
 * 7-day Placement Sprint (F15 update 2026-11-23). Owner-only: every query filters
 * by the session user's id. Task progress reuses verified quiz attempts and DSA
 * submissions; local practice and self-reports are labelled and never ranked.
 */

export class SprintError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const err = (s, c, m) => new SprintError(s, c, m);
const NOT_FOUND = () => err(404, "not_found", "This sprint isn't available.");
const col = (db) => db.collection("learningSprints");

const WEAK_RATIO = 0.6;
const DSA_MINUTES = { easy: 15, medium: 25, hard: 40 };
const DIFF_RANK = { easy: 0, medium: 1, hard: 2 };
const BROAD_DSA = new Set(["data-structures", "algorithms"]);
const STATUS_RANK = { not_found: 0, needs_evidence: 1, unchecked: 2, evidenced: 3 };

function oid(id) {
  if (typeof id !== "string" || !ObjectId.isValid(id)) throw NOT_FOUND();
  return new ObjectId(id);
}
const newId = () => randomBytes(6).toString("hex");

// ---------------- days (Asia/Kolkata calendar) ----------------

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
export const dayKey = (date) => dayFmt.format(date);
const dayNumber = (key) => Math.round(Date.UTC(...key.split("-").map((n, i) => (i === 1 ? Number(n) - 1 : Number(n)))) / 86400000);
/** 1 on the start day, 2 the next calendar day, … (not capped). */
export const sprintDay = (startDay, now) => dayNumber(dayKey(now)) - dayNumber(startDay) + 1;

// ---------------- content ----------------

/** Published, open quizzes and published DSA problems, each with normalised skills. */
export async function loadContent(db, now = new Date()) {
  const [quizzes, problems] = await Promise.all([
    db.collection("quizzes").find({ status: "published", opensAt: { $lte: now }, closesAt: { $gt: now } }, { projection: { title: 1, topic: 1, tags: 1, durationMin: 1, questions: 1 } }).toArray(),
    db.collection("dsaProblems").find({ status: "published" }, { projection: { title: 1, topic: 1, tags: 1, difficulty: 1 } }).sort({ createdAt: 1, _id: 1 }).toArray(),
  ]);
  const skillsOf = (x) => new Set(skillsInText([x.topic, x.title, ...(x.tags || [])].join(" | ")));
  return {
    quizzes: quizzes.map((q) => ({ id: String(q._id), title: q.title, minutes: q.durationMin, questions: q.questions?.length || 0, skills: skillsOf(q) })),
    problems: problems.map((p) => ({ id: String(p._id), title: p.title, topic: p.topic, difficulty: p.difficulty, skills: skillsOf(p) })),
  };
}

function problemMatches(p, skillKey) {
  if (p.skills.has(skillKey)) return true;
  // Broad DSA skills match any problem tagged with a specific DSA skill.
  return BROAD_DSA.has(skillKey) && [...p.skills].some((k) => skillByKey(k)?.kind === "dsa");
}

function allowedDifficulties(budget, status) {
  if (budget <= 10) return [];
  if (budget <= 20) return status === "needs_evidence" ? ["easy", "medium"] : ["easy"];
  return ["easy", "medium"];
}

// ---------------- reasons ----------------

function skillReason(role, skill, source) {
  const meta = `${skill.label} is ${skill.level} for ${role.label}`;
  if (skill.status === "not_found") return `Your résumé doesn't show ${skill.label} yet (from your résumé analysis). ${skill.why}`;
  if (skill.status === "needs_evidence") return `Your résumé mentions ${skill.label} but doesn't prove it yet (from your résumé analysis). ${skill.why}`;
  if (skill.status === "evidenced") return `Your résumé already shows ${skill.label}; this keeps it sharp. ${skill.why}`;
  return `${meta} (${source.label}). ${skill.why}`;
}

const label = (k) => skillByKey(k)?.label || k;

function quizTask(q, budget) {
  return { kind: "quiz", refId: q.id, title: q.title, minutes: q.minutes, pickedBy: `A published ${q.minutes}-minute quiz on this skill fits your ${budget}-minute day.` };
}
function dsaTask(p, budget) {
  return {
    kind: "dsa",
    refId: p.id,
    title: p.title,
    minutes: DSA_MINUTES[p.difficulty],
    difficulty: p.difficulty,
    pickedBy: `A ${p.difficulty} Company DSA problem (${p.topic}) fits your ${budget}-minute day.`,
  };
}
function curatedTask(skillKey) {
  const c = curatedFor(skillKey);
  return { kind: "curated", curatedKey: c.key, title: c.title, minutes: c.minutes, pickedBy: "A short Campus Pod practice task for this skill." };
}

/**
 * One day's tasks for a skill (pure). Rules, in order: open quiz that fits →
 * DSA problem at an allowed difficulty that fits → curated task. Fills the
 * budget, always at least one task, never repeats an item already used.
 */
export function pickTasks({ skill, budget, content, used }) {
  const quizzes = content.quizzes.filter((q) => q.skills.has(skill.key) && q.minutes <= budget && !used.has(`quiz:${q.id}`)).sort((a, b) => a.minutes - b.minutes);
  const diffs = allowedDifficulties(budget, skill.status);
  const problems = content.problems
    .filter((p) => diffs.includes(p.difficulty) && DSA_MINUTES[p.difficulty] <= budget && problemMatches(p, skill.key) && !used.has(`dsa:${p.id}`))
    .sort((a, b) => DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty]);
  const published = [...quizzes.map((q) => quizTask(q, budget)), ...problems.map((p) => dsaTask(p, budget))];
  const out = [];
  let total = 0;
  for (const t of published) {
    if (out.length && total + t.minutes > budget) continue;
    out.push(t);
    total += t.minutes;
    used.add(`${t.kind}:${t.refId}`);
    if (total >= budget || out.length >= 2) break;
  }
  if (!out.length) {
    const c = curatedTask(skill.key);
    c.missingNote = `No published quiz or DSA problem fits ${skill.label} in ${budget} minutes yet, so this is a Campus Pod practice task.`;
    out.push(c);
  } else if (budget - total >= 10) {
    out.push(curatedTask(skill.key));
  }
  return out;
}

/** Build the full 7-day plan (pure, given content). */
export function planSprint({ role, budget, skills, source, content }) {
  const used = new Set();
  const tasks = [];
  let order = 0;
  // Six skill days. Skills the student says they know always keep their (Show it) day;
  // practice skills fill the rest in priority order.
  const slots = SPRINT_DAYS - 1;
  const known = skills.filter((s) => s.mode === "show").slice(0, slots);
  const practice = skills.filter((s) => s.mode !== "show").slice(0, slots - known.length);
  const keep = new Set([...known, ...practice].map((s) => s.key));
  const days = skills.filter((s) => keep.has(s.key));
  days.forEach((skill, i) => {
    const day = i + 1;
    const reason = skillReason(role, skill, source);
    const picked =
      skill.mode === "show"
        ? [
            {
              kind: "show",
              title: `Show your ${skill.label}`,
              minutes: 10,
              pickedBy: `You said you already know ${skill.label}. Add a link or 2–3 sentences that demonstrate it — that's what an interviewer will ask for.`,
            },
          ]
        : pickTasks({ skill, budget, content, used });
    for (const t of picked) {
      tasks.push({ id: newId(), day, order: order++, skill: skill.key, state: "todo", verified: false, reason, ...t });
    }
  });
  const d = DELIVERABLES[role.deliverable];
  tasks.push({
    id: newId(),
    day: SPRINT_DAYS,
    order: order++,
    skill: null,
    kind: "deliverable",
    title: d.title,
    minutes: 45,
    state: "todo",
    verified: false,
    reason: `Finish with one piece of work you can show in a ${role.label} interview.`,
    pickedBy: "Every sprint ends with a practical deliverable.",
  });
  return tasks;
}

/** Role skills ordered by the analysis (if any) or the role template. */
export function orderSkills(role, analysis, knows = []) {
  const known = new Set(knows);
  const findings = new Map((analysis?.skills || []).map((s) => [s.key, s]));
  const list = role.skills.map((s, i) => {
    const f = findings.get(s.key);
    return {
      key: s.key,
      label: label(s.key),
      level: f?.level || s.level,
      status: analysis ? f?.status || "unchecked" : "unchecked",
      why: s.why,
      mode: known.has(s.key) ? "show" : "practice",
      i,
    };
  });
  if (analysis) {
    list.sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || (a.level === "required" ? 0 : 1) - (b.level === "required" ? 0 : 1) || a.i - b.i);
  }
  return list.map(({ i, ...s }) => s);
}

// ---------------- outcomes (privacy-safe: no text) ----------------

async function outcome(db, sprint, type, now = new Date()) {
  await db.collection("sprintOutcomes").updateOne(
    { sprintId: sprint._id, type },
    { $setOnInsert: { roleKey: sprint.roleKey, dayOffset: Math.max(0, sprintDay(sprint.startDay, now) - 1), at: now } },
    { upsert: true },
  );
}

// ---------------- setup + start ----------------

/** Completed analyses with each role skill's finding, for the setup form. */
export async function sprintSetupData(db, userId) {
  const docs = await db
    .collection("learningAnalyses")
    .find({ userId: String(userId), status: "completed" }, { projection: { "target.role": 1, "target.opportunity": 1, skills: 1, createdAt: 1 } })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();
  return docs.map((d) => ({
    id: String(d._id),
    role: d.target.role,
    opportunity: d.target.opportunity,
    createdAt: d.createdAt.toISOString(),
    findings: Object.fromEntries((d.skills || []).map((s) => [s.key, s.status])),
  }));
}

export async function startSprint(db, userId, { roleKey, budget, analysisId, knows = [] }, now = new Date()) {
  userId = String(userId);
  const existing = await col(db).findOne({ userId, open: true });
  if (existing) return { id: String(existing._id), created: false, first: nextAction(existing.tasks)?.id || null };
  const role = roleByKey(roleKey);
  if (!role) throw err(400, "validation_failed", "Choose a target role.");
  let analysis = null;
  if (analysisId) {
    analysis = await db.collection("learningAnalyses").findOne({ _id: oid(analysisId), userId, status: "completed" }, { projection: { skills: 1, "target.role": 1, createdAt: 1 } });
    if (!analysis) throw err(404, "not_found", "That résumé analysis isn't available.");
  }
  const source = analysis
    ? { kind: "analysis", analysisId: String(analysis._id), label: `your résumé analysis for ${analysis.target.role} (${dayKey(analysis.createdAt)})` }
    : { kind: "template", label: `role template: ${role.template.label}, with ${role.label} skills` };
  const skills = orderSkills(role, analysis, knows.filter((k) => role.skills.some((s) => s.key === k)));
  const content = await loadContent(db, now);
  const tasks = planSprint({ role, budget, skills, source, content });
  const doc = {
    userId,
    roleKey,
    budgetMin: budget,
    source,
    skills,
    startDay: dayKey(now),
    status: "active",
    open: true,
    tasks,
    confidence: {},
    activity: { localRuns: 0, localPasses: 0 },
    evidence: null,
    outcomes: {},
    lastVisitDay: dayKey(now),
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const { insertedId } = await col(db).insertOne(doc);
    await outcome(db, { ...doc, _id: insertedId }, "started", now);
    return { id: String(insertedId), created: true, first: nextAction(tasks)?.id || null };
  } catch (e) {
    if (e?.code !== 11000) throw e;
    const again = await col(db).findOne({ userId, open: true });
    return { id: String(again._id), created: false, first: nextAction(again.tasks)?.id || null };
  }
}

// ---------------- next action ----------------

const byPlan = (a, b) => a.day - b.day || a.order - b.order;

/** Transparent rule: follow-up → earliest to-do → skipped (oldest first) → deliverable. */
export function nextAction(tasks) {
  const practice = tasks.filter((t) => t.kind !== "deliverable");
  const todo = practice.filter((t) => t.state === "todo").sort(byPlan);
  const followUp = todo.find((t) => t.followUpOf);
  if (followUp) return followUp;
  if (todo.length) return todo[0];
  const skipped = practice.filter((t) => t.state === "skipped").sort((a, b) => a.order - b.order);
  if (skipped.length) return skipped[0];
  return tasks.find((t) => t.kind === "deliverable" && t.state !== "done") || null;
}

export const NEXT_RULES = [
  "A follow-up after a weak result or a “more practice” request comes first.",
  "Then the earliest unfinished task; work moved from a missed day comes before today's own.",
  "Skipped tasks come back after your other practice.",
  "The Day 7 deliverable comes last, but you can open it any time.",
];

// ---------------- sync (owner read) ----------------

/**
 * Add one follow-up for `task` to `tasks` (mutates). Rule: another quiz on the
 * skill (after a quiz) → an easier DSA problem → the skill's curated task. If that
 * curated task is already planned and unfinished, it is promoted (no duplicate);
 * if it's already done, the generic task is used.
 */
function addFollowUp(tasks, task, sprint, content, why) {
  const skill = sprint.skills.find((s) => s.key === task.skill) || { key: task.skill, label: label(task.skill), status: "not_found" };
  const used = new Set(tasks.filter((t) => t.refId).map((t) => `${t.kind}:${t.refId}`));
  const lowerThan = task.kind === "dsa" ? DIFF_RANK[task.difficulty] : 2;
  const easier = content.problems
    .filter((p) => DIFF_RANK[p.difficulty] < lowerThan && DSA_MINUTES[p.difficulty] <= Math.max(15, sprint.budgetMin) && problemMatches(p, skill.key) && !used.has(`dsa:${p.id}`))
    .sort((a, b) => DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty]);
  const otherQuiz = content.quizzes.find((q) => q.skills.has(skill.key) && q.minutes <= sprint.budgetMin && !used.has(`quiz:${q.id}`));
  let pick = null;
  if (task.kind === "quiz" && otherQuiz) pick = quizTask(otherQuiz, sprint.budgetMin);
  else if (easier[0]) pick = dsaTask(easier[0], sprint.budgetMin);
  else {
    const planned = tasks.find((t) => t.curatedKey === skill.key && t.id !== task.id);
    if (planned && planned.state !== "done") {
      Object.assign(planned, { state: "todo", followUpOf: task.id, reason: why, day: Math.min(planned.day, task.day), order: task.order - 0.5 });
      return;
    }
    pick = curatedTask(planned || task.curatedKey === skill.key ? "_generic" : skill.key);
  }
  tasks.push({ id: newId(), day: task.day, order: task.order - 0.5, skill: skill.key, state: "todo", verified: false, followUpOf: task.id, reason: why, ...pick });
}

/** Pull verified results into tasks, add follow-ups, carry forward missed work. Returns changed tasks or null. */
async function syncTasks(db, sprint, now) {
  const tasks = sprint.tasks.map((t) => ({ ...t }));
  let changed = false;
  const quizIds = tasks.filter((t) => t.kind === "quiz").map((t) => oid(t.refId));
  const dsaIds = tasks.filter((t) => t.kind === "dsa").map((t) => oid(t.refId));
  const [attempts, subs] = await Promise.all([
    quizIds.length ? db.collection("quizAttempts").find({ userId: sprint.userId, quizId: { $in: quizIds }, status: "submitted" }, { projection: { quizId: 1, score: 1, total: 1 } }).toArray() : [],
    dsaIds.length
      ? db
          .collection("dsaSubmissions")
          .aggregate([
            { $match: { userId: sprint.userId, problemId: { $in: dsaIds }, kind: "submit", verdict: { $ne: "judge_error" } } },
            { $group: { _id: "$problemId", accepted: { $max: { $cond: [{ $eq: ["$verdict", "accepted"] }, 1, 0] } }, n: { $sum: 1 } } },
          ])
          .toArray()
      : [],
  ]);
  const quizBy = new Map(attempts.map((a) => [String(a.quizId), a]));
  const subBy = new Map(subs.map((s) => [String(s._id), s]));
  const weakTasks = [];
  for (const t of tasks) {
    if (t.kind === "quiz" && t.state !== "done") {
      const a = quizBy.get(t.refId);
      if (a) {
        const weak = a.total > 0 && a.score / a.total < WEAK_RATIO;
        Object.assign(t, { state: "done", verified: true, doneAt: now, result: { score: a.score, total: a.total, weak, via: "quiz" } });
        changed = true;
        if (weak) weakTasks.push([t, `You scored ${a.score}/${a.total} on “${t.title}”, so here's one more practice task on ${label(t.skill)}.`]);
      }
    }
    if (t.kind === "dsa" && !(t.state === "done" && t.verified)) {
      const s = subBy.get(t.refId);
      if (s?.accepted) {
        Object.assign(t, { state: "done", verified: true, doneAt: t.doneAt || now, result: { weak: false, via: "judge" } });
        changed = true;
      } else if (s && !t.result?.weak && t.state !== "done") {
        t.result = { weak: true, via: "judge" };
        changed = true;
        weakTasks.push([t, `Your submission for “${t.title}” didn't pass yet, so try an easier ${label(t.skill)} task first.`]);
      }
    }
  }
  if (weakTasks.length) {
    const content = await loadContent(db, now);
    for (const [t, why] of weakTasks) {
      if (tasks.some((x) => x.followUpOf === t.id)) continue;
      addFollowUp(tasks, t, sprint, content, why);
    }
  }
  // Missed days: unfinished practice moves to today; completed work never moves.
  const today = Math.min(SPRINT_DAYS, sprintDay(sprint.startDay, now));
  for (const t of tasks) {
    if (t.kind !== "deliverable" && t.state === "todo" && t.day < today) {
      t.carriedFrom = t.carriedFrom || t.day;
      t.day = today;
      t.order -= 1000; // ahead of today's own tasks
      changed = true;
    }
  }
  return changed ? tasks : null;
}

/** Optimistic write of a new task list (version-guarded). */
async function writeTasks(db, sprint, tasks, extra = {}) {
  const res = await col(db).updateOne({ _id: sprint._id, version: sprint.version }, { $set: { tasks, updatedAt: new Date(), ...extra }, $inc: { version: 1 } });
  return res.modifiedCount === 1;
}

async function firstTaskOutcome(db, sprint, tasks, now) {
  if (tasks.some((t) => t.state === "done")) {
    await outcome(db, sprint, "first_task_completed", now);
  }
}

/**
 * The owner's active sprint (synced), or their latest finished one. Also
 * records a return visit (another calendar day within 7 days of the start).
 */
export async function loadSprint(db, userId, now = new Date(), { recordVisit = true } = {}) {
  userId = String(userId);
  for (let attempt = 0; attempt < 3; attempt++) {
    const sprint = await col(db).findOne({ userId, open: true });
    if (!sprint) {
      const last = await col(db).findOne({ userId }, { sort: { createdAt: -1 } });
      return { active: null, last: last ? sprintView(last, now) : null };
    }
    const tasks = await syncTasks(db, sprint, now);
    if (tasks && !(await writeTasks(db, sprint, tasks))) continue; // raced: re-read
    const current = tasks ? { ...sprint, tasks, version: sprint.version + 1 } : sprint;
    if (tasks) await firstTaskOutcome(db, current, tasks, now);
    if (recordVisit) {
      const today = dayKey(now);
      const day = sprintDay(sprint.startDay, now);
      if (today !== sprint.lastVisitDay) await col(db).updateOne({ _id: sprint._id }, { $set: { lastVisitDay: today } });
      if (today !== sprint.startDay && day >= 2 && day <= SPRINT_DAYS) await outcome(db, current, "returned_within_7d", now);
    }
    return { active: sprintView(current, now), last: null };
  }
  throw err(409, "busy", "Your sprint is updating. Refresh in a moment.");
}

function hrefFor(t) {
  if (t.kind === "quiz") return `/quizzes/${t.refId}`;
  if (t.kind === "dsa") return `/dsa/${t.refId}`;
  if (t.kind === "deliverable") return "/learning/sprint/deliverable";
  return `/learning?task=${t.id}#sprint-task`;
}

function taskView(t) {
  const curated = t.curatedKey ? curatedFor(t.curatedKey) : null;
  return {
    id: t.id,
    day: t.day,
    kind: t.kind,
    skill: t.skill,
    skillLabel: t.skill ? label(t.skill) : null,
    title: t.title,
    minutes: t.minutes,
    difficulty: t.difficulty || null,
    state: t.state,
    verified: Boolean(t.verified),
    result: t.result || null,
    reason: t.reason,
    pickedBy: t.pickedBy,
    missingNote: t.missingNote || null,
    followUp: Boolean(t.followUpOf),
    carriedFrom: t.carriedFrom || null,
    note: t.note || "",
    steps: curated?.steps || null,
    doneWhen: curated?.done || null,
    href: hrefFor(t),
  };
}

export function sprintView(s, now = new Date()) {
  const role = roleByKey(s.roleKey);
  const next = s.status === "active" ? nextAction(s.tasks) : null;
  const tasks = [...s.tasks].sort(byPlan).map(taskView);
  const practice = s.tasks.filter((t) => t.kind !== "deliverable");
  return {
    id: String(s._id),
    roleKey: s.roleKey,
    roleLabel: role?.label || s.roleKey,
    budgetMin: s.budgetMin,
    source: s.source,
    skills: s.skills,
    status: s.status,
    startDay: s.startDay,
    today: Math.min(SPRINT_DAYS, Math.max(1, sprintDay(s.startDay, now))),
    tasks,
    next: next ? taskView(next) : null,
    counts: {
      done: practice.filter((t) => t.state === "done").length,
      verified: practice.filter((t) => t.state === "done" && t.verified).length,
      total: practice.length,
      skipped: practice.filter((t) => t.state === "skipped").length,
    },
    confidence: s.confidence || {},
    activity: s.activity || { localRuns: 0, localPasses: 0 },
    evidence: s.evidence || null,
    deliverable: { key: role?.deliverable, ...(DELIVERABLES[role?.deliverable] || {}) },
  };
}

/** Home Today card: one task, minutes, reason, link. */
export async function todayCard(db, userId, now = new Date()) {
  const { active } = await loadSprint(db, userId, now);
  if (!active?.next) return active ? { done: true, roleLabel: active.roleLabel } : null;
  const n = active.next;
  return { roleLabel: active.roleLabel, day: active.today, title: n.title, minutes: n.minutes, reason: n.missingNote || n.pickedBy, why: n.reason, href: n.href, kind: n.kind, carriedFrom: n.carriedFrom, followUp: n.followUp };
}

// ---------------- task actions ----------------

async function ownedOpen(db, userId, sprintId) {
  const s = await col(db).findOne({ _id: oid(sprintId), userId: String(userId) });
  if (!s) throw NOT_FOUND();
  return s;
}

/**
 * done (self-report: curated/show) | skip | more | confidence. Version-guarded,
 * and each op is a no-op when already applied, so repeated clicks are safe.
 */
export async function taskAction(db, userId, sprintId, { taskId, op, note, confidence }, now = new Date()) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const s = await ownedOpen(db, userId, sprintId);
    const task = s.tasks.find((t) => t.id === taskId);
    if (!task) throw err(404, "not_found", "This task isn't in your sprint.");
    if (op === "confidence") {
      if (!task.skill) throw err(400, "validation_failed", "This task has no skill to rate.");
      await col(db).updateOne({ _id: s._id }, { $set: { [`confidence.${task.skill}`]: confidence, updatedAt: now } });
      return { ok: true };
    }
    if (s.status !== "active") throw err(409, "sprint_ended", "This sprint has ended.");
    const tasks = s.tasks.map((t) => ({ ...t }));
    const t = tasks.find((x) => x.id === taskId);
    let message = "";
    if (op === "done") {
      if (t.kind === "quiz") throw err(409, "verified_only", "Quiz tasks complete when you submit the quiz.");
      if (t.kind === "dsa") throw err(409, "verified_only", "DSA tasks complete from an accepted submission, or when all sample tests pass in Local practice.");
      if (t.kind === "deliverable") throw err(409, "evidence_required", "Save your evidence to finish the deliverable.");
      if (t.state === "done") return { ok: true, message: "Already done." };
      Object.assign(t, { state: "done", verified: false, doneAt: now, result: { weak: false, via: "self" }, note: note || t.note || "" });
      message = "Marked done.";
    } else if (op === "skip") {
      if (t.kind === "deliverable") throw err(409, "validation_failed", "The deliverable can't be skipped.");
      if (t.state !== "todo") return { ok: true, message: "Already skipped." };
      t.state = "skipped";
      t.order = Math.max(...tasks.map((x) => x.order)) + 1;
      message = "Skipped for now. It comes back after your other practice tasks.";
    } else if (op === "more") {
      if (t.kind === "deliverable" || t.state === "done") throw err(409, "validation_failed", "Ask for more practice on an unfinished task.");
      if (tasks.some((x) => x.followUpOf === t.id && x.state === "todo")) return { ok: true, message: "An easier task is already waiting before this one." };
      if (t.state === "skipped") t.state = "todo";
      const content = await loadContent(db, now);
      addFollowUp(tasks, t, s, content, `You asked for more practice on ${label(t.skill)}, so this easier task comes first. Then “${t.title}” comes back.`);
      message = `Added an easier ${label(t.skill)} task next. “${t.title}” comes back after it.`;
    }
    if (await writeTasks(db, s, tasks)) {
      if (op === "done") await outcome(db, s, "first_task_completed", now);
      return { ok: true, message, next: nextAction(tasks)?.id || null };
    }
  }
  throw err(409, "busy", "Your sprint changed. Refresh and try again.");
}

/** Local browser practice: counts as activity; all samples passing completes the DSA task (unverified). */
export async function recordLocalPractice(db, userId, { problemId, passed, total }, now = new Date()) {
  const s = await col(db).findOne({ userId: String(userId), open: true });
  const task = s?.tasks.find((t) => t.kind === "dsa" && t.refId === problemId && t.state !== "done");
  if (!task) return { counted: false };
  const allPassed = total > 0 && passed === total;
  const tasks = s.tasks.map((t) => (t.id === task.id && allPassed ? { ...t, state: "done", verified: false, doneAt: now, result: { weak: false, via: "local" } } : t));
  const ok = await col(db).updateOne(
    { _id: s._id, version: s.version },
    { $set: { tasks, updatedAt: now }, $inc: { version: 1, "activity.localRuns": 1, "activity.localPasses": allPassed ? 1 : 0 } },
  );
  if (ok.modifiedCount && allPassed) await outcome(db, s, "first_task_completed", now);
  return { counted: Boolean(ok.modifiedCount), completed: allPassed };
}

// ---------------- evidence ----------------

export async function saveEvidence(db, userId, sprintId, values, now = new Date()) {
  const s = await ownedOpen(db, userId, sprintId);
  if (s.status === "ended") throw err(409, "sprint_ended", "This sprint was ended.");
  const role = roleByKey(s.roleKey);
  const d = DELIVERABLES[role.deliverable];
  const fields = Object.fromEntries(d.fields.map((f) => [f.key, String(values.fields?.[f.key] || "").trim()]));
  const checklist = d.checklist.map((_, i) => Boolean(values.checklist?.[i]));
  const bullet = String(values.bullet || "").trim() || bulletDraft(s.roleKey, fields);
  const evidence = {
    link: values.link,
    fields,
    writeup: values.writeup,
    checklist,
    bullet: bullet.slice(0, PROFILE_LIMITS.itemDetail[1]),
    savedAt: now,
    onProfile: Boolean(s.evidence?.onProfile),
    profileProjectId: s.evidence?.profileProjectId || null,
  };
  const tasks = s.tasks.map((t) => (t.kind === "deliverable" ? { ...t, state: "done", verified: false, doneAt: t.doneAt || now, result: { weak: false, via: "evidence" } } : t));
  await col(db).updateOne({ _id: s._id }, { $set: { evidence, tasks, status: "completed", updatedAt: now }, $unset: { open: "" }, $inc: { version: 1 } });
  if (evidence.onProfile && evidence.profileProjectId) {
    await db
      .collection("profiles")
      .updateOne(
        { _id: String(userId), "projects.id": evidence.profileProjectId },
        { $set: { "projects.$.title": d.title, "projects.$.link": evidence.link, "projects.$.description": evidence.bullet, updatedAt: now } },
      );
  }
  await outcome(db, s, "evidence_saved", now);
  await outcome(db, s, "first_task_completed", now);
  return { ok: true };
}

/** Explicit opt-in: add (or remove) the evidence as a profile project. */
export async function setOnProfile(db, userId, sprintId, value, now = new Date()) {
  const s = await ownedOpen(db, userId, sprintId);
  if (!s.evidence) throw err(409, "evidence_required", "Save your evidence first.");
  const uid = String(userId);
  const d = DELIVERABLES[roleByKey(s.roleKey).deliverable];
  if (value) {
    if (s.evidence.onProfile) return { ok: true };
    if (/\[[^\]]*\]/.test(s.evidence.bullet)) {
      throw err(409, "bullet_unfinished", "Replace the [bracketed] parts of your résumé bullet with your own words, save, then add it to your profile.");
    }
    const projectId = randomUUID();
    const res = await db.collection("profiles").updateOne(
      { _id: uid, [`projects.${PROFILE_LIMITS.listItems - 1}`]: { $exists: false } },
      { $push: { projects: { id: projectId, title: d.title, link: s.evidence.link, description: s.evidence.bullet } }, $set: { updatedAt: now } },
    );
    if (!res.matchedCount) {
      const exists = await db.collection("profiles").findOne({ _id: uid }, { projection: { _id: 1 } });
      throw exists ? err(409, "profile_full", `Your profile already lists ${PROFILE_LIMITS.listItems} projects. Remove one first.`) : err(409, "no_profile", "Set up your profile first, then add this project.");
    }
    const claimed = await col(db).updateOne({ _id: s._id, "evidence.onProfile": { $ne: true } }, { $set: { "evidence.onProfile": true, "evidence.profileProjectId": projectId } });
    if (!claimed.modifiedCount) await db.collection("profiles").updateOne({ _id: uid }, { $pull: { projects: { id: projectId } } }); // lost a race: undo ours
    return { ok: true };
  }
  if (s.evidence.profileProjectId) await db.collection("profiles").updateOne({ _id: uid }, { $pull: { projects: { id: s.evidence.profileProjectId } }, $set: { updatedAt: now } });
  await col(db).updateOne({ _id: s._id }, { $set: { "evidence.onProfile": false, "evidence.profileProjectId": null } });
  return { ok: true };
}

export async function endSprint(db, userId, sprintId, now = new Date()) {
  const s = await ownedOpen(db, userId, sprintId);
  if (s.status !== "active") return { ok: true };
  await col(db).updateOne({ _id: s._id, status: "active" }, { $set: { status: "ended", endedAt: now, updatedAt: now }, $unset: { open: "" }, $inc: { version: 1 } });
  return { ok: true };
}

/** Owner read of any of their sprints (deliverable page uses the latest). */
export async function latestSprintForDeliverable(db, userId, now = new Date()) {
  const { active, last } = await loadSprint(db, userId, now, { recordVisit: false });
  return active || (last && last.status === "completed" ? last : null);
}
