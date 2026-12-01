import "server-only";
import { ObjectId } from "mongodb";
import { collectEvidence } from "./mastery";
import { itemSchedules, parseItem, revisionQueue } from "@/lib/shared/revision";
import { localDay, quizSkill } from "@/lib/shared/mastery";
import { skillByKey } from "@/lib/shared/skills";

/**
 * F24 PodRecall: the signed-in student's due-review queue and recall answers.
 * Owner-only by query. The answer key is returned only AFTER a recorded answer, for a quiz the
 * student already submitted (the F10 review page already shows it to that same student).
 */
export class RevisionError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const err = (s, c, m) => new RevisionError(s, c, m);
const col = (db) => db.collection("recallAttempts");

export async function revisionView(db, userId, now = new Date()) {
  const { events } = await collectEvidence(db, userId);
  const queue = revisionQueue(itemSchedules(events), now);
  const quizIds = new Set();
  const problemIds = new Set();
  for (const d of queue.due) {
    const p = parseItem(d.item);
    if (p?.kind === "quiz") quizIds.add(p.quizId);
    if (p?.kind === "dsa") problemIds.add(p.problemId);
  }
  const [quizzes, problems] = await Promise.all([
    quizIds.size
      ? db
          .collection("quizzes")
          .find({ _id: { $in: [...quizIds].map((id) => new ObjectId(id)) } }, { projection: { title: 1, "questions.id": 1, "questions.prompt": 1, "questions.options": 1 } })
          .toArray()
      : [],
    problemIds.size
      ? db
          .collection("dsaProblems")
          .find({ _id: { $in: [...problemIds].map((id) => new ObjectId(id)) }, status: "published" }, { projection: { title: 1, difficulty: 1 } })
          .toArray()
      : [],
  ]);
  const quizById = new Map(quizzes.map((q) => [String(q._id), q]));
  const problemById = new Map(problems.map((p) => [String(p._id), p]));

  const items = [];
  for (const d of queue.due) {
    const p = parseItem(d.item);
    const base = { item: d.item, skill: skillByKey(d.skill)?.label || d.skill, due: d.due.toISOString(), last: d.last.toISOString(), lastCorrect: d.lastCorrect };
    if (p?.kind === "quiz") {
      const q = quizById.get(p.quizId)?.questions?.find((x) => x.id === p.qid);
      if (q) items.push({ ...base, kind: "quiz", source: quizById.get(p.quizId).title, prompt: q.prompt, options: q.options.map((o) => ({ id: o.id, text: o.text })) });
    } else if (p?.kind === "dsa") {
      const pr = problemById.get(p.problemId);
      if (pr) items.push({ ...base, kind: "dsa", problemId: p.problemId, title: pr.title, difficulty: pr.difficulty || "" });
    }
  }
  return {
    items,
    waiting: queue.waiting,
    upcomingWeek: queue.upcomingWeek,
    nextDue: queue.nextDue ? queue.nextDue.toISOString() : null,
    total: queue.total,
  };
}

/** Record one recall answer for a due quiz item. Same item + same local day → first result (replay). */
export async function answerRecall(db, userId, { item, optionId, rating = null }, now = new Date()) {
  userId = String(userId);
  const p = parseItem(item);
  if (!p || p.kind !== "quiz") throw err(404, "not_found", "That review item doesn't exist.");
  const quizId = new ObjectId(p.quizId);
  const [quiz, attempt] = await Promise.all([
    db.collection("quizzes").findOne({ _id: quizId }, { projection: { topic: 1, tags: 1, questions: 1 } }),
    db.collection("quizAttempts").findOne({ quizId, userId, status: "submitted" }, { projection: { _id: 1 } }),
  ]);
  const question = quiz?.questions?.find((q) => q.id === p.qid);
  if (!quiz || !attempt || !question) throw err(404, "not_found", "That review item doesn't exist.");
  if (!question.options.some((o) => o.id === optionId)) throw err(400, "validation_failed", "Pick one of the listed options.");

  const day = localDay(now);
  const reveal = (row) => ({
    correct: row.correct,
    correctOptionId: question.correctOptionId,
    explanation: question.explanation || "",
  });
  const existing = await col(db).findOne({ userId, item, day });
  if (existing) return { ...reveal(existing), replayed: true, nextDue: await nextDueFor(db, userId, item) };

  const { events } = await collectEvidence(db, userId);
  const schedule = itemSchedules(events).find((s) => s.item === item);
  if (!schedule || !schedule.due || schedule.due > now) throw err(409, "not_due", "This item isn't due for review yet.");

  const row = { userId, item, skill: quizSkill(quiz) || schedule.skill, day, optionId, correct: optionId === question.correctOptionId, rating, at: now };
  try {
    await col(db).insertOne(row);
  } catch (e) {
    if (e?.code !== 11000) throw e;
    const again = await col(db).findOne({ userId, item, day });
    return { ...reveal(again), replayed: true, nextDue: await nextDueFor(db, userId, item) };
  }
  return { ...reveal(row), replayed: false, nextDue: await nextDueFor(db, userId, item) };
}

async function nextDueFor(db, userId, item) {
  const { events } = await collectEvidence(db, userId);
  const due = itemSchedules(events).find((s) => s.item === item)?.due;
  return due ? due.toISOString() : null;
}
