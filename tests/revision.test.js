// F24 revision queue. Pure queue + server flows on a throwaway in-memory replica set.
// Test-only fixtures: quiz/problem documents are placeholders, not content.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { itemSchedules, parseItem, revisionQueue } from "@/lib/shared/revision";
import { answerRecall, revisionView } from "@/lib/server/revision";
import { skillOverview } from "@/lib/server/mastery";
import { recallAnswerSchema } from "@/lib/server/schemas";
import { featureForApi, featureForPage } from "@/lib/shared/features";

const DAY = 86_400_000;
const T0 = new Date("2026-11-02T06:00:00Z");
const at = (d) => new Date(T0.getTime() + d * DAY);
const ev = (item, correct, d) => ({ key: `${item}:${d}`, item, skill: "arrays", mode: "independent", correct, at: at(d) });

describe("queue", () => {
  it("schedules per item: 1 → 3 days after successes, 1 day after a miss", () => {
    const s = itemSchedules([ev("quiz:a:x", true, 0), ev("quiz:a:x", true, 1), ev("dsa:b", false, 0)]);
    expect(s.find((x) => x.item === "quiz:a:x").due.getTime()).toBe(at(4).getTime());
    expect(s.find((x) => x.item === "dsa:b").due.getTime()).toBe(at(1).getTime());
  });
  it("ignores practice, unknown and module items", () => {
    expect(itemSchedules([{ ...ev("quiz:a:x", null, 0) }, { ...ev("module:arrays", true, 0), mode: "practice" }])).toEqual([]);
  });
  it("caps the day at 20, oldest first, and keeps the overflow waiting", () => {
    const sch = Array.from({ length: 25 }, (_, i) => ({ item: `dsa:${i}`, due: at(-i), skill: "x" }));
    const q = revisionQueue([...sch, { item: "dsa:later", due: at(3), skill: "x" }], at(0));
    expect(q.due).toHaveLength(20);
    expect(q.due[0].item).toBe("dsa:24");
    expect(q.waiting).toBe(5);
    expect(q.upcomingWeek).toBe(1);
    expect(q.nextDue.getTime()).toBe(at(3).getTime());
  });
  it("parses only well-formed items", () => {
    expect(parseItem("quiz:0123456789abcdef01234567:q1")).toEqual({ kind: "quiz", quizId: "0123456789abcdef01234567", qid: "q1" });
    expect(parseItem("dsa:0123456789abcdef01234567")).toEqual({ kind: "dsa", problemId: "0123456789abcdef01234567" });
    expect(parseItem("quiz:../../x")).toBeNull();
  });
  it("schema and flag", () => {
    expect(recallAnswerSchema.safeParse({ item: "dsa:0123456789abcdef01234567", optionId: "a" }).success).toBe(false);
    expect(recallAnswerSchema.safeParse({ item: "quiz:0123456789abcdef01234567:q1", optionId: "a", extra: 1 }).success).toBe(false);
    expect(featureForPage("/revision")).toBe("revision");
    expect(featureForApi("/api/revision")).toBe("revision");
  });
});

let replSet;
let client;
let db;
const COLS = ["quizzes", "quizAttempts", "dsaProblems", "dsaSubmissions", "learningProgress", "recallAttempts"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("revision-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("recallAttempts").createIndex({ userId: 1, item: 1, day: 1 }, { unique: true });
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function fixture() {
  const quizId = new ObjectId();
  await db.collection("quizzes").insertOne({
    _id: quizId,
    title: "Test quiz",
    topic: "Hashing",
    tags: [],
    questions: [
      { id: "q1", prompt: "Test prompt one", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correctOptionId: "a", explanation: "Because A." },
      { id: "q2", prompt: "Test prompt two", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correctOptionId: "b", explanation: "" },
    ],
  });
  await db.collection("quizAttempts").insertOne({ quizId, userId: "s1", status: "submitted", submittedAt: T0, answers: { q1: "a", q2: "a" } });
  const pid = new ObjectId();
  await db.collection("dsaProblems").insertOne({ _id: pid, title: "Test problem", topic: "Graphs", status: "published", hiddenTests: [{ input: "secret", output: "secret" }] });
  await db.collection("dsaSubmissions").insertOne({ problemId: pid, userId: "s1", kind: "submit", verdict: "accepted", createdAt: T0 });
  return { quizId, pid, q1: `quiz:${quizId}:q1`, q2: `quiz:${quizId}:q2` };
}

describe("server", () => {
  it("shows due items without the answer key", async () => {
    const { q1, q2, pid } = await fixture();
    const v = await revisionView(db, "s1", at(1.5));
    expect(v.items.map((i) => i.item).sort()).toEqual([q1, q2, `dsa:${pid}`].sort());
    const text = JSON.stringify(v);
    expect(text).not.toContain("correctOptionId");
    expect(text).not.toContain("Because A.");
    expect(text).not.toContain("secret");
    expect((await revisionView(db, "s1", at(0.5))).items).toEqual([]);
    expect((await revisionView(db, "nobody", at(2))).total).toBe(0);
  });

  it("scores a due recall, replays the same local day (IST), and feeds retention without new items", async () => {
    const { q1, q2 } = await fixture();
    await expect(answerRecall(db, "s1", { item: q1, optionId: "a" }, at(0.5))).rejects.toMatchObject({ status: 409, code: "not_due" });
    const r = await answerRecall(db, "s1", { item: q1, optionId: "a", rating: "easy" }, at(1.2));
    expect(r).toMatchObject({ correct: true, correctOptionId: "a", explanation: "Because A.", replayed: false });
    expect(new Date(r.nextDue).getTime()).toBe(at(1.2 + 3).getTime());
    const again = await answerRecall(db, "s1", { item: q1, optionId: "b" }, at(1.3));
    expect(again).toMatchObject({ correct: true, replayed: true });
    expect(await db.collection("recallAttempts").countDocuments()).toBe(1);

    const wrong = await answerRecall(db, "s1", { item: q2, optionId: "a" }, at(1.2));
    expect(wrong.correct).toBe(false);
    expect(new Date(wrong.nextDue).getTime()).toBe(at(2.2).getTime());

    const before = (await skillOverview(db, "s1")).skills.find((s) => s.key === "hashing");
    expect(before.items).toBe(2);
    await answerRecall(db, "s1", { item: q1, optionId: "a" }, at(9));
    const after = (await skillOverview(db, "s1")).skills.find((s) => s.key === "hashing");
    expect(after.items).toBe(2);
    expect(after.p).toBeGreaterThan(before.p);
  });

  it("refuses other students, unknown items and invalid options", async () => {
    const { q1, quizId } = await fixture();
    await expect(answerRecall(db, "s2", { item: q1, optionId: "a" }, at(2))).rejects.toMatchObject({ status: 404 });
    await expect(answerRecall(db, "s1", { item: `quiz:${quizId}:nope`, optionId: "a" }, at(2))).rejects.toMatchObject({ status: 404 });
    await expect(answerRecall(db, "s1", { item: q1, optionId: "z" }, at(2))).rejects.toMatchObject({ status: 400 });
    await expect(answerRecall(db, "s1", { item: `dsa:${new ObjectId()}`, optionId: "a" }, at(2))).rejects.toMatchObject({ status: 404 });
  });
});
