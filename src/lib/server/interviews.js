import "server-only";
import { ObjectId } from "mongodb";
import { ANSWER_MAX, QUESTIONS_PER_SESSION, SESSION_MINUTES, actionList, dimensionsFor, pickQuestions, splitPoints } from "@/lib/shared/interview";
import { skillByKey } from "@/lib/shared/skills";

/**
 * F27 interview practice. Owner-only by query. Questions are frozen into the session at start;
 * key points and model answers leave the server only after the student submits.
 * Self-scores are self-reported and never feed mastery.
 */
export class InterviewError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const err = (s, c, m) => new InterviewError(s, c, m);
const sessions = (db) => db.collection("interviewSessions");

function visibleQuery(user, now) {
  return {
    status: "published",
    audience: { $in: ["all", ...(user?.collegeId ? [String(user.collegeId)] : [])] },
    startsAt: { $lte: now },
    $or: [{ endsAt: null }, { endsAt: { $exists: false } }, { endsAt: { $gt: now } }],
  };
}

/** Skills that have published questions for this round (for the start form). */
export async function availableSkills(db, user, round, now = new Date()) {
  const keys = await db.collection("interviewQuestions").distinct("skill", { ...visibleQuery(user, now), round });
  return keys.filter((k) => k && skillByKey(k)).map((k) => ({ value: k, label: skillByKey(k).label }));
}

/** Published, visible question counts per round. */
export async function roundCounts(db, user, now = new Date()) {
  const [technical, hr] = await Promise.all(["technical", "hr"].map((round) => db.collection("interviewQuestions").countDocuments({ ...visibleQuery(user, now), round })));
  return { technical, hr };
}

function view(s, now = new Date()) {
  const submitted = s.status !== "started";
  return {
    id: String(s._id),
    round: s.round,
    skill: s.skill || null,
    status: s.status,
    startedAt: s.startedAt.toISOString(),
    deadline: s.deadline.toISOString(),
    overtime: !submitted && now > s.deadline,
    submittedAt: s.submittedAt ? s.submittedAt.toISOString() : null,
    late: Boolean(s.late),
    dimensions: dimensionsFor(s.round),
    questions: s.questions.map((q) => ({
      id: q.id,
      title: q.title,
      followUp: q.followUp || "",
      skill: q.skill || null,
      answer: s.answers?.[q.id] || { main: "", followUp: "" },
      ...(submitted ? { keyPoints: q.keyPoints, modelAnswer: q.modelAnswer || "" } : {}),
      rating: s.ratings?.[q.id] || null,
    })),
    actions: s.status === "self_scored" ? actionList(s) : [],
  };
}

async function own(db, userId, sessionId) {
  if (!ObjectId.isValid(sessionId)) throw err(404, "not_found", "That session doesn't exist.");
  const s = await sessions(db).findOne({ _id: new ObjectId(sessionId), userId: String(userId) });
  if (!s) throw err(404, "not_found", "That session doesn't exist.");
  return s;
}

export async function activeSession(db, userId, now = new Date()) {
  const s = await sessions(db).findOne({ userId: String(userId), status: "started" });
  return s ? view(s, now) : null;
}

/** Start (or return the active) session with up to 3 frozen questions. */
export async function startSession(db, user, { round, skill = null }, now = new Date()) {
  const userId = String(user.id);
  const active = await sessions(db).findOne({ userId, status: "started" });
  if (active) return view(active, now);
  const query = { ...visibleQuery(user, now), round, ...(skill ? { skill } : {}) };
  const pool = (await db.collection("interviewQuestions").find(query, { projection: { title: 1, followUp: 1, keyPoints: 1, modelAnswer: 1, skill: 1, version: 1 } }).limit(500).toArray()).map((q) => ({ ...q, id: String(q._id) }));
  if (!pool.length) throw err(404, "no_questions", "No published questions for this round yet.");
  const past = await sessions(db).find({ userId }, { projection: { "questions.id": 1, startedAt: 1 } }).sort({ startedAt: -1 }).limit(100).toArray();
  const seen = new Map();
  for (const p of past) for (const q of p.questions) if (!seen.has(q.id)) seen.set(q.id, p.startedAt);
  const picked = pickQuestions(pool, seen, QUESTIONS_PER_SESSION);
  const doc = {
    userId,
    round,
    skill: skill || null,
    questions: picked.map((q) => ({ id: q.id, version: q.version || 1, title: q.title, followUp: q.followUp || "", keyPoints: splitPoints(q.keyPoints), modelAnswer: q.modelAnswer || "", skill: q.skill || null })),
    answers: {},
    status: "started",
    startedAt: now,
    deadline: new Date(now.getTime() + SESSION_MINUTES * 60_000),
  };
  try {
    const { insertedId } = await sessions(db).insertOne(doc);
    return view({ ...doc, _id: insertedId }, now);
  } catch (e) {
    if (e?.code !== 11000) throw e;
    return view(await sessions(db).findOne({ userId, status: "started" }), now);
  }
}

export async function saveAnswer(db, userId, { sessionId, questionId, main = "", followUp = "" }) {
  const s = await own(db, userId, sessionId);
  if (s.status !== "started") throw err(409, "submitted", "This session is already submitted.");
  if (!s.questions.some((q) => q.id === questionId)) throw err(404, "not_found", "That question isn't in this session.");
  await sessions(db).updateOne({ _id: s._id, status: "started" }, { $set: { [`answers.${questionId}`]: { main: main.slice(0, ANSWER_MAX), followUp: followUp.slice(0, ANSWER_MAX) } } });
  return { ok: true };
}

export async function submitSession(db, userId, { sessionId, answers = {} }, now = new Date()) {
  const s = await own(db, userId, sessionId);
  if (s.status !== "started") return view(s, now);
  const merged = { ...(s.answers || {}) };
  for (const q of s.questions) {
    const a = answers[q.id];
    if (a) merged[q.id] = { main: String(a.main || "").slice(0, ANSWER_MAX), followUp: String(a.followUp || "").slice(0, ANSWER_MAX) };
  }
  await sessions(db).updateOne({ _id: s._id, status: "started" }, { $set: { answers: merged, status: "submitted", submittedAt: now, late: now > s.deadline } });
  return view(await sessions(db).findOne({ _id: s._id }), now);
}

export async function rateSession(db, userId, { sessionId, ratings }, now = new Date()) {
  const s = await own(db, userId, sessionId);
  if (s.status === "started") throw err(409, "not_submitted", "Submit your answers before scoring them.");
  const dims = dimensionsFor(s.round);
  const clean = {};
  for (const q of s.questions) {
    const r = ratings[q.id];
    if (!r) throw err(400, "validation_failed", "Score every question.");
    const keys = Object.keys(r).sort();
    if (keys.join() !== [...dims].sort().join()) throw err(400, "validation_failed", "Score each rubric dimension that applies to this round.");
    clean[q.id] = Object.fromEntries(dims.map((d) => [d, r[d]]));
  }
  await sessions(db).updateOne({ _id: s._id }, { $set: { ratings: clean, status: "self_scored", scoredAt: now } });
  return view(await sessions(db).findOne({ _id: s._id }), now);
}

export async function getSession(db, userId, sessionId, now = new Date()) {
  return view(await own(db, userId, sessionId), now);
}

/** Last 10 finished sessions with average self-score per dimension. */
export async function recentSessions(db, userId) {
  const list = await sessions(db).find({ userId: String(userId), status: { $ne: "started" } }).sort({ startedAt: -1 }).limit(10).toArray();
  return list.map((s) => {
    const dims = dimensionsFor(s.round);
    const avg = Object.fromEntries(
      dims.map((d) => {
        const vals = Object.values(s.ratings || {}).map((r) => r[d]).filter((v) => typeof v === "number");
        return [d, vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null];
      }),
    );
    return { id: String(s._id), round: s.round, status: s.status, startedAt: s.startedAt.toISOString(), questions: s.questions.length, avg };
  });
}
