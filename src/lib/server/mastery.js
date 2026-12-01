import "server-only";
import { checkpointEvidence, dsaEvidence, dsaSkill, overview, quizEvidence, quizSkill, recallEvidence } from "@/lib/shared/mastery";

/**
 * F23 PodBrain: every evidence event for the signed-in student, derived from their own immutable
 * records (submitted quiz attempts, DSA submits, learning checkpoints, F24 recall answers).
 * Read-only; owner-only by query — every read is filtered by the session user's id.
 * Hidden tests, code and answer keys never leave this module (answer keys are used only to score).
 */
export async function collectEvidence(db, userId) {
  userId = String(userId);
  const [attempts, submissions, progress, recalls] = await Promise.all([
    db.collection("quizAttempts").find({ userId, status: "submitted" }, { projection: { quizId: 1, answers: 1, status: 1, submittedAt: 1 } }).toArray(),
    db
      .collection("dsaSubmissions")
      .find({ userId, kind: "submit" }, { projection: { problemId: 1, kind: 1, verdict: 1, proctored: 1, createdAt: 1 } })
      .toArray(),
    db.collection("learningProgress").find({ userId, checkpoint: { $exists: true } }, { projection: { skill: 1, checkpoint: 1, updatedAt: 1 } }).toArray(),
    db.collection("recallAttempts").find({ userId }, { projection: { item: 1, skill: 1, day: 1, correct: 1, at: 1 } }).toArray(),
  ]);

  const [quizzes, problems] = await Promise.all([
    attempts.length
      ? db.collection("quizzes").find({ _id: { $in: attempts.map((a) => a.quizId) } }, { projection: { topic: 1, tags: 1, "questions.id": 1, "questions.correctOptionId": 1 } }).toArray()
      : [],
    submissions.length ? db.collection("dsaProblems").find({ _id: { $in: submissions.map((s) => s.problemId) } }, { projection: { topic: 1, tags: 1 } }).toArray() : [],
  ]);

  const events = [];
  let unmapped = 0;
  const quizById = new Map(quizzes.map((q) => [String(q._id), q]));
  for (const a of attempts) {
    const quiz = quizById.get(String(a.quizId));
    if (!quiz) continue;
    const skill = quizSkill(quiz);
    if (!skill) {
      unmapped += 1;
      continue;
    }
    events.push(...quizEvidence(quiz, a, skill));
  }

  const subsByProblem = new Map();
  for (const s of submissions) {
    const k = String(s.problemId);
    if (!subsByProblem.has(k)) subsByProblem.set(k, []);
    subsByProblem.get(k).push(s);
  }
  for (const p of problems) events.push(...dsaEvidence(subsByProblem.get(String(p._id)) || [], p, dsaSkill(p)));
  for (const pr of progress) events.push(...checkpointEvidence(pr));
  events.push(...recallEvidence(recalls));

  return { events, unmapped, sources: { quizzes: attempts.length, dsaSubmits: submissions.length, checkpoints: progress.length, recalls: recalls.length } };
}

export async function skillOverview(db, userId) {
  const { events, unmapped, sources } = await collectEvidence(db, userId);
  return { ...overview(events), unmapped, sources };
}
