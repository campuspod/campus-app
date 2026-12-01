import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { periodOf, periodRange } from "@/lib/shared/periods";

export class QuizError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const err = (s, c, m) => new QuizError(s, c, m);
const NOT_FOUND = () => err(404, "not_found", "This quiz isn't available.");
export const GRACE_MS = 30_000;

function oid(id) {
  if (!ObjectId.isValid(id)) throw NOT_FOUND();
  return new ObjectId(id);
}

const isOpen = (q, now) => q.status === "published" && q.opensAt <= now && q.closesAt > now;

// ---------------- admin ----------------

function withQuestionIds(questions) {
  return questions.map((q) => ({ ...q, id: q.id || randomUUID().slice(0, 12), explanation: q.explanation || "" }));
}

export async function createQuiz(db, adminId, values) {
  const now = new Date();
  const { insertedId } = await db.collection("quizzes").insertOne({
    ...values,
    questions: withQuestionIds(values.questions),
    status: "draft",
    version: 1,
    createdBy: String(adminId),
    createdAt: now,
    updatedAt: now,
  });
  return String(insertedId);
}

export async function updateQuiz(db, id, version, values) {
  const _id = oid(id);
  const res = await db
    .collection("quizzes")
    .updateOne({ _id, version, status: "draft" }, { $set: { ...values, questions: withQuestionIds(values.questions), updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount === 1) return;
  const q = await db.collection("quizzes").findOne({ _id }, { projection: { status: 1 } });
  if (!q) throw NOT_FOUND();
  if (q.status !== "draft") throw err(409, "locked", "Published quizzes can't be edited. Archive it and create a new one.");
  throw err(409, "stale", "This quiz changed since you opened it. Reload and try again.");
}

export async function setQuizStatus(db, adminId, id, action) {
  const _id = oid(id);
  const q = await db.collection("quizzes").findOne({ _id });
  if (!q) throw NOT_FOUND();
  if (action === "publish") {
    if (q.status !== "draft") throw err(409, "wrong_status", "Only drafts can be published.");
    if (q.closesAt <= new Date()) throw err(422, "dates_passed", "The close time has passed. Update it before publishing.");
  }
  const res = await db
    .collection("quizzes")
    .updateOne({ _id, status: action === "publish" ? "draft" : { $ne: "archived" } }, { $set: { status: action === "publish" ? "published" : "archived", updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount !== 1) throw err(409, "wrong_status", "This quiz already changed.");
  await db.collection("auditLog").insertOne({ at: new Date(), actorId: String(adminId), action: `quiz.${action}`, target: { type: "quiz", id: _id }, details: { title: q.title } });
}

export async function adminQuizzes(db) {
  const quizzes = await db.collection("quizzes").find({}, { projection: { title: 1, topic: 1, kind: 1, status: 1, opensAt: 1, closesAt: 1, questions: 1 } }).sort({ opensAt: -1 }).limit(200).toArray();
  const stats = await db
    .collection("quizAttempts")
    .aggregate([{ $match: { status: "submitted" } }, { $group: { _id: "$quizId", attempts: { $sum: 1 }, score: { $sum: "$score" }, total: { $sum: "$total" } } }])
    .toArray();
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  return quizzes.map((q) => {
    const s = byId.get(String(q._id));
    return {
      id: String(q._id),
      title: q.title,
      topic: q.topic,
      kind: q.kind,
      status: q.status,
      opensAt: q.opensAt.toISOString(),
      closesAt: q.closesAt.toISOString(),
      questionCount: q.questions.length,
      attempts: s?.attempts || 0,
      average: s && s.total ? Math.round((s.score / s.total) * 100) : null,
    };
  });
}

export async function getQuizForEdit(db, id) {
  const q = await db.collection("quizzes").findOne({ _id: oid(id) });
  if (!q) return null;
  return {
    id: String(q._id),
    status: q.status,
    version: q.version,
    values: {
      title: q.title,
      topic: q.topic,
      kind: q.kind,
      tags: q.tags || [],
      durationMin: String(q.durationMin),
      opensAt: q.opensAt.toISOString(),
      closesAt: q.closesAt.toISOString(),
      questions: q.questions.map(({ id, prompt, options, correctOptionId, explanation }) => ({ id, prompt, options, correctOptionId, explanation })),
    },
  };
}

// ---------------- students ----------------

/** Questions without answers — the only shape sent before submission. */
function publicQuestions(q) {
  return q.questions.map(({ id, prompt, options }) => ({ id, prompt, options: options.map(({ id: oidv, text }) => ({ id: oidv, text })) }));
}

function score(q, answers) {
  let correct = 0;
  for (const question of q.questions) if (answers?.[question.id] === question.correctOptionId) correct += 1;
  return { score: correct, total: q.questions.length };
}

/** Close out an in-progress attempt whose deadline (plus grace) has passed. */
export async function finalizeIfExpired(db, quiz, attempt, now = new Date()) {
  if (!attempt || attempt.status !== "in_progress") return attempt;
  if (attempt.deadline.getTime() + GRACE_MS > now.getTime()) return attempt;
  const s = score(quiz, attempt.answers);
  const res = await db.collection("quizAttempts").findOneAndUpdate(
    { _id: attempt._id, status: "in_progress" },
    { $set: { status: "submitted", submittedAt: attempt.deadline, ...s, timeTakenMs: attempt.deadline - attempt.startedAt, autoSubmitted: true } },
    { returnDocument: "after" },
  );
  return res || (await db.collection("quizAttempts").findOne({ _id: attempt._id }));
}

async function currentOf(db, kind, userId, now) {
  const q = await db
    .collection("quizzes")
    .find({ status: "published", kind, opensAt: { $lte: now }, closesAt: { $gt: now } })
    .sort({ opensAt: -1 })
    .limit(1)
    .next();
  if (!q) return null;
  let attempt = await db.collection("quizAttempts").findOne({ quizId: q._id, userId: String(userId) });
  attempt = await finalizeIfExpired(db, q, attempt, now);
  return {
    id: String(q._id),
    title: q.title,
    topic: q.topic,
    questionCount: q.questions.length,
    durationMin: q.durationMin,
    closesAt: q.closesAt.toISOString(),
    attempt: attempt ? { status: attempt.status, score: attempt.score ?? null, total: attempt.total ?? q.questions.length } : null,
  };
}

export async function hub(db, userId, now = new Date()) {
  const [daily, weekly, attempts] = await Promise.all([
    currentOf(db, "daily", userId, now),
    currentOf(db, "weekly", userId, now),
    db.collection("quizAttempts").find({ userId: String(userId), status: "submitted" }).sort({ submittedAt: -1 }).limit(100).toArray(),
  ]);
  const quizzes = await db.collection("quizzes").find({ _id: { $in: attempts.slice(0, 10).map((a) => a.quizId) } }, { projection: { title: 1 } }).toArray();
  const titles = new Map(quizzes.map((q) => [String(q._id), q.title]));
  const answered = attempts.reduce((n, a) => n + (a.total || 0), 0);
  const correct = attempts.reduce((n, a) => n + (a.score || 0), 0);
  return {
    daily,
    weekly,
    recent: attempts.slice(0, 10).map((a) => ({ quizId: String(a.quizId), title: titles.get(String(a.quizId)) || "Quiz", score: a.score, total: a.total, submittedAt: a.submittedAt.toISOString() })),
    progress: { completed: attempts.length, accuracy: answered ? Math.round((correct / answered) * 100) : null },
  };
}

/** Extended Quiz Hub data (current-month progress, attempt types/points) preserving `hub()` contract. */
export async function quizHubView(db, userId, now = new Date()) {
  const [daily, weekly, attempts] = await Promise.all([
    currentOf(db, "daily", userId, now),
    currentOf(db, "weekly", userId, now),
    db.collection("quizAttempts").find({ userId: String(userId), status: "submitted" }).sort({ submittedAt: -1 }).limit(100).toArray(),
  ]);
  const quizIds = [...new Set(attempts.slice(0, 20).map((a) => a.quizId))];
  const quizzes = await db.collection("quizzes").find({ _id: { $in: quizIds } }, { projection: { title: 1, kind: 1 } }).toArray();
  const metaMap = new Map(quizzes.map((q) => [String(q._id), q]));

  const [mStart, mEnd] = periodRange(periodOf(now));
  const monthAttempts = attempts.filter((a) => a.submittedAt >= mStart && a.submittedAt < mEnd);
  const mAnswered = monthAttempts.reduce((n, a) => n + (a.total || 0), 0);
  const mCorrect = monthAttempts.reduce((n, a) => n + (a.score || 0), 0);

  return {
    daily,
    weekly,
    recent: attempts.slice(0, 12).map((a) => {
      const m = metaMap.get(String(a.quizId));
      const total = a.total || 0;
      const sc = a.score || 0;
      return {
        quizId: String(a.quizId),
        title: m?.title || "Quiz",
        kind: m?.kind || "daily",
        score: sc,
        total,
        accuracy: total ? Math.round((sc / total) * 100) : 0,
        points: sc * 10,
        submittedAt: a.submittedAt.toISOString(),
      };
    }),
    progress: {
      completed: monthAttempts.length,
      accuracy: mAnswered ? Math.round((mCorrect / mAnswered) * 100) : null,
      points: mCorrect * 10,
    },
  };
}

/** Student view of a quiz + their attempt. Never includes answers before submission. */
export async function getAttemptView(db, userId, id, now = new Date()) {
  if (!ObjectId.isValid(id)) return null;
  const q = await db.collection("quizzes").findOne({ _id: new ObjectId(id), status: { $in: ["published", "archived"] } });
  if (!q) return null;
  let attempt = await db.collection("quizAttempts").findOne({ quizId: q._id, userId: String(userId) });
  attempt = await finalizeIfExpired(db, q, attempt, now);
  if (!attempt && !isOpen(q, now)) return { id: String(q._id), title: q.title, topic: q.topic, closed: true, questionCount: q.questions.length, durationMin: q.durationMin, attempt: null, questions: [] };
  return {
    id: String(q._id),
    title: q.title,
    topic: q.topic,
    kind: q.kind,
    closed: !isOpen(q, now),
    questionCount: q.questions.length,
    durationMin: q.durationMin,
    attempt: attempt
      ? { status: attempt.status, deadline: attempt.deadline.toISOString(), answers: attempt.answers || {}, score: attempt.score ?? null, total: attempt.total ?? null }
      : null,
    // Questions are only sent once an attempt exists (so the timer can't be dodged by reading first).
    questions: attempt && attempt.status === "in_progress" ? publicQuestions(q) : [],
  };
}

export async function startAttempt(db, userId, id, now = new Date()) {
  const q = await db.collection("quizzes").findOne({ _id: oid(id) });
  if (!q || q.status !== "published") throw NOT_FOUND();
  const existing = await db.collection("quizAttempts").findOne({ quizId: q._id, userId: String(userId) });
  if (existing) return existing;
  if (!isOpen(q, now)) throw err(409, "closed", "This quiz isn't open right now.");
  const deadline = new Date(Math.min(now.getTime() + q.durationMin * 60_000, q.closesAt.getTime()));
  try {
    await db.collection("quizAttempts").insertOne({ quizId: q._id, userId: String(userId), startedAt: now, deadline, answers: {}, status: "in_progress" });
  } catch (e) {
    if (e?.code !== 11000) throw e; // a concurrent start won; return that attempt
  }
  return db.collection("quizAttempts").findOne({ quizId: q._id, userId: String(userId) });
}

async function loadForWrite(db, userId, id) {
  const q = await db.collection("quizzes").findOne({ _id: oid(id) });
  if (!q) throw NOT_FOUND();
  const attempt = await db.collection("quizAttempts").findOne({ quizId: q._id, userId: String(userId) });
  if (!attempt) throw err(409, "not_started", "Start the quiz first.");
  return { q, attempt };
}

function checkAnswer(q, questionId, optionId) {
  const question = q.questions.find((x) => x.id === questionId);
  if (!question || !question.options.some((o) => o.id === optionId)) throw err(400, "validation_failed", "That answer isn't one of the options.");
}

export async function saveAnswer(db, userId, id, questionId, optionId, now = new Date()) {
  const { q, attempt } = await loadForWrite(db, userId, id);
  checkAnswer(q, questionId, optionId);
  const res = await db.collection("quizAttempts").updateOne(
    { _id: attempt._id, status: "in_progress", deadline: { $gt: new Date(now.getTime() - GRACE_MS) } },
    { $set: { [`answers.${questionId}`]: optionId } },
  );
  if (res.matchedCount !== 1) {
    await finalizeIfExpired(db, q, attempt, now);
    throw err(409, "time_up", "Time's up. Your saved answers were submitted.");
  }
}

export async function submitAttempt(db, userId, id, answers = {}, now = new Date()) {
  const { q, attempt } = await loadForWrite(db, userId, id);
  if (attempt.status === "submitted") return { score: attempt.score, total: attempt.total, already: true };
  const late = attempt.deadline.getTime() + GRACE_MS <= now.getTime();
  const merged = { ...(attempt.answers || {}) };
  if (!late) {
    for (const [qid, opt] of Object.entries(answers)) {
      checkAnswer(q, qid, opt);
      merged[qid] = opt;
    }
  }
  const s = score(q, merged);
  const submittedAt = late ? attempt.deadline : now;
  const res = await db.collection("quizAttempts").findOneAndUpdate(
    { _id: attempt._id, status: "in_progress" },
    { $set: { answers: merged, status: "submitted", submittedAt, ...s, timeTakenMs: submittedAt - attempt.startedAt, ...(late ? { autoSubmitted: true } : {}) } },
    { returnDocument: "after" },
  );
  const final = res || (await db.collection("quizAttempts").findOne({ _id: attempt._id }));
  return { score: final.score, total: final.total, late };
}

/** Answers + explanations — only for the owner's submitted attempt. */
export async function getReview(db, userId, id, now = new Date()) {
  if (!ObjectId.isValid(id)) return null;
  const q = await db.collection("quizzes").findOne({ _id: new ObjectId(id) });
  if (!q) return null;
  let attempt = await db.collection("quizAttempts").findOne({ quizId: q._id, userId: String(userId) });
  attempt = await finalizeIfExpired(db, q, attempt, now);
  if (!attempt || attempt.status !== "submitted") return { id: String(q._id), title: q.title, locked: true };
  return {
    id: String(q._id),
    title: q.title,
    topic: q.topic,
    locked: false,
    score: attempt.score,
    total: attempt.total,
    submittedAt: attempt.submittedAt.toISOString(),
    autoSubmitted: Boolean(attempt.autoSubmitted),
    questions: q.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options,
      correctOptionId: question.correctOptionId,
      explanation: question.explanation,
      chosen: attempt.answers?.[question.id] || null,
    })),
  };
}
