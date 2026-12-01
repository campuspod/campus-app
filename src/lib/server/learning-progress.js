import "server-only";
import { ObjectId } from "mongodb";
import { moduleFor, PASS_MARK } from "@/lib/shared/learning-modules";
import { skillByKey, skillsInText } from "@/lib/shared/skills";
import { LearningError } from "./learning";

/**
 * Module progress (per student + skill) and Question Practice sets. Lesson
 * completion, practice outcomes (existing quiz attempts / DSA submissions) and
 * résumé evidence are tracked separately. Owner-only.
 */

const err = (s, c, m) => new LearningError(s, c, m);
const col = (db) => db.collection("learningProgress");

function progressView(p, m) {
  const done = Boolean(p?.completedAt);
  return {
    opened: p?.opened || [],
    taskDone: Boolean(p?.taskDoneAt),
    checkpoint: p?.checkpoint ? { correct: p.checkpoint.correct, total: p.checkpoint.total, passed: Boolean(p.checkpoint.passedAt), results: p.checkpoint.results || [] } : null,
    completed: done,
    completedAt: p?.completedAt ? p.completedAt.toISOString() : null,
    total: m ? m.checkpoint.length : 0,
  };
}

export async function getProgress(db, userId, skill) {
  const m = moduleFor(skill);
  const p = await col(db).findOne({ userId: String(userId), skill });
  return progressView(p, m);
}

export async function progressMap(db, userId) {
  const docs = await col(db).find({ userId: String(userId) }).toArray();
  return Object.fromEntries(docs.map((d) => [d.skill, { completed: Boolean(d.completedAt), taskDone: Boolean(d.taskDoneAt), passed: Boolean(d.checkpoint?.passedAt) }]));
}

async function markCompleteIfReady(db, userId, skill) {
  await col(db).updateOne(
    { userId, skill, taskDoneAt: { $exists: true }, "checkpoint.passedAt": { $exists: true }, completedAt: { $exists: false } },
    { $set: { completedAt: new Date() } },
  );
}

/** open (a section) | task (mark the hands-on task done) | checkpoint (graded here). Idempotent. */
export async function moduleAction(db, userId, skill, body) {
  userId = String(userId);
  const m = moduleFor(skill);
  if (!m) throw err(404, "no_module", "There's no lesson for this skill yet.");
  const now = new Date();
  const base = { $setOnInsert: { userId, skill, createdAt: now } };
  if (body.action === "open") {
    await col(db).updateOne({ userId, skill }, { ...base, $addToSet: { opened: body.section }, $set: { updatedAt: now } }, { upsert: true });
  } else if (body.action === "task") {
    await col(db).updateOne({ userId, skill }, { ...base, $min: { taskDoneAt: now }, $set: { updatedAt: now } }, { upsert: true });
  } else {
    if (body.answers.length !== m.checkpoint.length) throw err(400, "validation_failed", "Answer every checkpoint question.");
    const results = m.checkpoint.map((q, i) => ({ correct: body.answers[i] === q.answer, answer: q.answer, explanation: q.explanation }));
    const correct = results.filter((r) => r.correct).length;
    const passed = correct >= PASS_MARK;
    // A later failed retry never takes away an earlier pass.
    const prev = await col(db).findOne({ userId, skill }, { projection: { "checkpoint.passedAt": 1 } });
    const passedAt = passed ? prev?.checkpoint?.passedAt || now : prev?.checkpoint?.passedAt;
    await col(db).updateOne(
      { userId, skill },
      { ...base, $set: { checkpoint: { answers: body.answers, correct, total: m.checkpoint.length, results, ...(passedAt ? { passedAt } : {}) }, updatedAt: now } },
      { upsert: true },
    );
  }
  await markCompleteIfReady(db, userId, skill);
  return getProgress(db, userId, skill);
}

// ---------------- Question Practice ----------------

const DIFF = { easy: 0, medium: 1, hard: 2 };

/** Latest completed, scored report's gaps (required/unclear first). */
export async function currentGaps(db, userId) {
  const a = await db
    .collection("learningAnalyses")
    .findOne({ userId: String(userId), status: "completed", score: { $exists: true } }, { sort: { createdAt: -1 }, projection: { skills: 1, "target.role": 1 } });
  if (!a) return { role: null, analysisId: null, gaps: [] };
  const order = { required: 0, unclear: 1, preferred: 2 };
  const gaps = a.skills
    .filter((s) => s.status !== "evidenced")
    .sort((x, y) => order[x.level] - order[y.level] || (x.status === "not_found" ? 0 : 1) - (y.status === "not_found" ? 0 : 1))
    .map((s) => ({ key: s.key, label: s.label, level: s.level, status: s.status }));
  return { role: a.target.role, analysisId: String(a._id), gaps };
}

/**
 * Published, open quizzes and published DSA problems matching the chosen skill
 * (or all current gaps), with the student's previous attempts. Read-only:
 * attempts and ranked submissions stay with their own features.
 */
export async function practiceSet(db, userId, { skill = "", difficulty = "" } = {}, now = new Date()) {
  userId = String(userId);
  const { role, analysisId, gaps } = await currentGaps(db, userId);
  const wanted = skill ? [skill] : gaps.map((g) => g.key);
  const [quizzes, problems] = await Promise.all([
    db.collection("quizzes").find({ status: "published", opensAt: { $lte: now }, closesAt: { $gt: now } }, { projection: { title: 1, topic: 1, tags: 1, kind: 1, durationMin: 1, questions: 1 } }).toArray(),
    db.collection("dsaProblems").find({ status: "published" }, { projection: { title: 1, topic: 1, tags: 1, difficulty: 1 } }).sort({ createdAt: 1, _id: 1 }).toArray(),
  ]);
  const skillsOf = (x) => new Set(skillsInText([x.topic, x.title, ...(x.tags || [])].join(" | ")));
  const broad = new Set(["data-structures", "algorithms"]);
  const matchesDsa = (set, k) => set.has(k) || (broad.has(k) && [...set].some((s) => skillByKey(s)?.kind === "dsa"));
  const [attempts, subs] = await Promise.all([
    db.collection("quizAttempts").find({ userId, quizId: { $in: quizzes.map((q) => q._id) } }, { projection: { quizId: 1, status: 1, score: 1, total: 1 } }).toArray(),
    db.collection("dsaSubmissions").aggregate([
      { $match: { userId, problemId: { $in: problems.map((p) => p._id) } } },
      { $group: { _id: "$problemId", attempts: { $sum: 1 }, accepted: { $max: { $cond: [{ $and: [{ $eq: ["$kind", "submit"] }, { $eq: ["$verdict", "accepted"] }] }, 1, 0] } } } },
    ]).toArray(),
  ]);
  const aBy = new Map(attempts.map((a) => [String(a.quizId), a]));
  const sBy = new Map(subs.map((s) => [String(s._id), s]));
  const groups = wanted.map((k) => {
    const items = [];
    for (const q of quizzes) {
      if (!skillsOf(q).has(k)) continue;
      const a = aBy.get(String(q._id));
      items.push({
        type: "quiz",
        id: String(q._id),
        title: q.title,
        difficulty: null,
        detail: `${q.kind === "weekly" ? "Weekly" : "Daily"} quiz · ${q.questions.length} questions · ${q.durationMin} min`,
        href: a?.status === "submitted" ? `/quizzes/${q._id}/review` : `/quizzes/${q._id}`,
        previous: a?.status === "submitted" ? `Scored ${a.score}/${a.total} — see explanations` : a ? "In progress" : null,
        done: a?.status === "submitted",
      });
    }
    for (const p of problems) {
      if (!matchesDsa(skillsOf(p), k)) continue;
      if (difficulty && p.difficulty !== difficulty) continue;
      const s = sBy.get(String(p._id));
      items.push({
        type: "dsa",
        id: String(p._id),
        title: p.title,
        difficulty: p.difficulty,
        detail: `Coding · ${p.topic}`,
        href: `/dsa/${p._id}`,
        previous: s ? (s.accepted ? "Solved" : `${s.attempts} ${s.attempts === 1 ? "attempt" : "attempts"}, not solved yet`) : null,
        done: Boolean(s?.accepted),
      });
    }
    // Unfinished first, then easier first; capped so the set stays focused.
    items.sort((x, y) => Number(x.done) - Number(y.done) || (DIFF[x.difficulty] ?? -1) - (DIFF[y.difficulty] ?? -1));
    const g = gaps.find((x) => x.key === k);
    return { key: k, label: skillByKey(k)?.label || k, level: g?.level || null, status: g?.status || null, items: items.slice(0, 12), total: items.length };
  });
  return { role, analysisId, gaps, groups, filtered: { skill, difficulty } };
}
