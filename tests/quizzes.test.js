// Runs against a throwaway in-memory MongoDB. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  GRACE_MS,
  createQuiz,
  getAttemptView,
  getReview,
  hub,
  saveAnswer,
  setQuizStatus,
  startAttempt,
  submitAttempt,
  updateQuiz,
} from "@/lib/server/quizzes";
import { quizCreateSchema } from "@/lib/server/schemas";

let server;
let client;
let db;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("quiz-tests");
  await db.collection("quizAttempts").createIndex({ quizId: 1, userId: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of ["quizzes", "quizAttempts", "auditLog"]) await db.collection(c).deleteMany({});
});

const at = (min) => new Date(Date.now() + min * 60_000).toISOString();

function values(extra = {}) {
  return quizCreateSchema.parse({
    values: {
      title: "Test Quiz",
      topic: "Testing",
      kind: "daily",
      durationMin: 5,
      opensAt: at(-10),
      closesAt: at(600),
      questions: [
        { id: "q1", prompt: "Pick A", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correctOptionId: "a", explanation: "A is right." },
        { id: "q2", prompt: "Pick B", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correctOptionId: "b" },
      ],
      ...extra,
    },
  }).values;
}

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

async function live(extra) {
  const id = await createQuiz(db, "admin-1", values(extra));
  await setQuizStatus(db, "admin-1", id, "publish");
  return id;
}

describe("authoring", () => {
  it("requires exactly one valid correct option and ordered dates", () => {
    const bad = (extra) => quizCreateSchema.safeParse({ values: { ...values(), ...extra, opensAt: extra.opensAt ?? at(-10), closesAt: extra.closesAt ?? at(600) } }).success;
    expect(bad({ questions: [{ prompt: "Pick", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correctOptionId: "z" }] })).toBe(false);
    expect(bad({ questions: [{ prompt: "Pick", options: [{ id: "a", text: "A" }], correctOptionId: "a" }] })).toBe(false);
    expect(bad({ closesAt: at(-20) })).toBe(false);
  });

  it("locks published quizzes and audits status changes", async () => {
    const id = await live();
    expect((await failure(updateQuiz(db, id, 2, values({ title: "Changed" })))).code).toBe("locked");
    expect(await db.collection("auditLog").countDocuments({ action: "quiz.publish" })).toBe(1);
  });
});

describe("taking a quiz", () => {
  it("never sends answers before submission, then reveals them in review", async () => {
    const id = await live();
    expect((await getAttemptView(db, "u1", id)).questions).toEqual([]); // nothing before starting
    await startAttempt(db, "u1", id);
    const view = await getAttemptView(db, "u1", id);
    expect(view.questions).toHaveLength(2);
    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain("correctOptionId");
    expect(serialized).not.toContain("A is right");
    expect((await getReview(db, "u1", id)).locked).toBe(true);
    await saveAnswer(db, "u1", id, "q1", "a");
    const result = await submitAttempt(db, "u1", id, { q2: "a" });
    expect(result).toMatchObject({ score: 1, total: 2 });
    const review = await getReview(db, "u1", id);
    expect(review.locked).toBe(false);
    expect(review.questions[0]).toMatchObject({ chosen: "a", correctOptionId: "a", explanation: "A is right." });
    // Submitting again doesn't re-score.
    expect((await submitAttempt(db, "u1", id, { q2: "b" })).already).toBe(true);
  });

  it("allows one attempt even with concurrent starts", async () => {
    const id = await live();
    await Promise.all(Array.from({ length: 6 }, () => startAttempt(db, "u1", id)));
    expect(await db.collection("quizAttempts").countDocuments()).toBe(1);
  });

  it("rejects unknown questions/options and quizzes that aren't open", async () => {
    const id = await live();
    await startAttempt(db, "u1", id);
    expect((await failure(saveAnswer(db, "u1", id, "q9", "a"))).status).toBe(400);
    expect((await failure(saveAnswer(db, "u1", id, "q1", "z"))).status).toBe(400);
    const later = await live({ opensAt: at(60), closesAt: at(120) });
    expect((await failure(startAttempt(db, "u2", later))).code).toBe("closed");
    const draft = await createQuiz(db, "admin-1", values());
    expect((await failure(startAttempt(db, "u2", draft))).status).toBe(404);
  });

  it("enforces the deadline with a grace window, scoring saved answers", async () => {
    const id = await live({ durationMin: 1 });
    const start = new Date();
    await startAttempt(db, "u1", id, start);
    await saveAnswer(db, "u1", id, "q1", "a", new Date(start.getTime() + 30_000));
    const tooLate = new Date(start.getTime() + 60_000 + GRACE_MS + 1000);
    expect((await failure(saveAnswer(db, "u1", id, "q2", "b", tooLate))).code).toBe("time_up");
    const attempt = await db.collection("quizAttempts").findOne({ userId: "u1" });
    expect(attempt).toMatchObject({ status: "submitted", score: 1, total: 2, autoSubmitted: true });
  });

  it("ignores late submitted answers and caps the timer at the close time", async () => {
    const id = await live({ durationMin: 60, closesAt: at(2) });
    const a = await startAttempt(db, "u1", id);
    expect(a.deadline.getTime()).toBeLessThanOrEqual(Date.now() + 2 * 60_000 + 1000);
    const r = await submitAttempt(db, "u1", id, { q1: "a", q2: "b" }, new Date(a.deadline.getTime() + GRACE_MS + 1));
    expect(r).toMatchObject({ score: 0, late: true });
  });
});

describe("hub", () => {
  it("shows the open daily/weekly quiz and the member's progress", async () => {
    const daily = await live();
    await live({ kind: "weekly", title: "Weekly Test" });
    let h = await hub(db, "u1");
    expect(h.daily).toMatchObject({ title: "Test Quiz", questionCount: 2, attempt: null });
    expect(h.weekly.title).toBe("Weekly Test");
    expect(h.progress).toEqual({ completed: 0, accuracy: null });
    await startAttempt(db, "u1", daily);
    await submitAttempt(db, "u1", daily, { q1: "a", q2: "b" });
    h = await hub(db, "u1");
    expect(h.daily.attempt).toMatchObject({ status: "submitted", score: 2 });
    expect(h.progress).toEqual({ completed: 1, accuracy: 100 });
    expect(h.recent[0]).toMatchObject({ title: "Test Quiz", score: 2, total: 2 });
    expect((await hub(db, "someone-else")).recent).toEqual([]);
    expect(await db.collection("quizzes").countDocuments({ _id: new ObjectId(daily) })).toBe(1);
  });
});
