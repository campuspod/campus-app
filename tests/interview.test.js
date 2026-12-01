// F27 interview practice. Pure rubric/picking + server flows on a throwaway in-memory replica set.
// Test-only fixtures: question texts are placeholders, not content.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { actionList, dimensionsFor, pickQuestions, splitPoints } from "@/lib/shared/interview";
import { activeSession, availableSkills, getSession, rateSession, recentSessions, roundCounts, saveAnswer, startSession, submitSession } from "@/lib/server/interviews";
import { skillOverview } from "@/lib/server/mastery";
import { interviewActionSchema, itemCreateSchema } from "@/lib/server/schemas";
import { featureForApi, featureForPage } from "@/lib/shared/features";

const NOW = new Date("2026-11-10T06:00:00Z");

describe("pure", () => {
  it("rubric dimensions per round", () => {
    expect(dimensionsFor("technical")).toEqual(["technical", "reasoning", "clarity", "examples"]);
    expect(dimensionsFor("hr")).toEqual(["reasoning", "clarity", "examples"]);
  });
  it("picks unseen first, then least recently seen", () => {
    const pool = ["c", "a", "b", "d"].map((id) => ({ id }));
    const seen = new Map([
      ["a", new Date(2)],
      ["d", new Date(1)],
    ]);
    expect(pickQuestions(pool, seen, 3).map((q) => q.id)).toEqual(["b", "c", "d"]);
    expect(pickQuestions(pool, new Map(), 2).map((q) => q.id)).toEqual(["a", "b"]);
  });
  it("splits key points and builds a deduplicated action list", () => {
    expect(splitPoints("- one\n2. two\n\n• three")).toEqual(["one", "two", "three"]);
    const s = {
      questions: [
        { id: "q1", skill: "sql" },
        { id: "q2", skill: null },
      ],
      ratings: { q1: { technical: 1, reasoning: 2, clarity: 4, examples: 3 }, q2: { technical: 3, reasoning: 0, clarity: 4, examples: 4 } },
    };
    const a = actionList(s);
    expect(a.map((x) => x.dimension)).toEqual(["Technical correctness", "Reasoning"]);
    expect(a[0].href).toBe("/practice?skill=sql");
  });
  it("schemas: allowlisted values, no extra fields; CMS kind validates", () => {
    expect(interviewActionSchema.safeParse({ action: "start", round: "technical", skill: "sql" }).success).toBe(true);
    expect(interviewActionSchema.safeParse({ action: "start", round: "technical", skill: "astrology" }).success).toBe(false);
    expect(interviewActionSchema.safeParse({ action: "rate", sessionId: "0".repeat(24), ratings: { ["1".repeat(24)]: { reasoning: 5, clarity: 1, examples: 1 } } }).success).toBe(false);
    const ok = itemCreateSchema("interviewQuestions").safeParse({
      values: { title: "Placeholder question text?", round: "hr", skill: "", keyPoints: "Point one\nPoint two", followUp: "", modelAnswer: "", audience: "all", startsAt: "2026-11-01T00:00:00.000Z", endsAt: null },
    });
    expect(ok.success).toBe(true);
    expect(ok.data.values.skill).toBeNull();
    expect(featureForPage("/interview")).toBe("interview");
    expect(featureForApi("/api/interview")).toBe("interview");
  });
});

let replSet;
let client;
let db;
const COLS = ["interviewQuestions", "interviewSessions", "quizAttempts", "dsaSubmissions", "learningProgress", "recallAttempts"];
const S1 = { id: "s1", collegeId: null };

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("interview-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("interviewSessions").createIndex({ userId: 1 }, { unique: true, partialFilterExpression: { status: "started" } });
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function question(over = {}) {
  const { insertedId } = await db.collection("interviewQuestions").insertOne({
    title: "Placeholder technical question?",
    round: "technical",
    skill: "sql",
    keyPoints: "Secret point A\nSecret point B",
    followUp: "Placeholder follow-up?",
    modelAnswer: "Secret model answer",
    audience: "all",
    status: "published",
    version: 1,
    startsAt: new Date("2026-11-01T00:00:00Z"),
    endsAt: null,
    ...over,
  });
  return String(insertedId);
}

describe("server", () => {
  it("only published, visible, in-window questions count", async () => {
    await question();
    await question({ status: "draft" });
    await question({ audience: String(new ObjectId()) });
    await question({ endsAt: new Date("2026-11-05T00:00:00Z") });
    await question({ round: "hr", skill: null });
    expect(await roundCounts(db, S1, NOW)).toEqual({ technical: 1, hr: 1 });
    expect((await availableSkills(db, S1, "technical", NOW)).map((s) => s.value)).toEqual(["sql"]);
  });

  it("one active session; secrets hidden until submit; snapshot survives edits", async () => {
    const qid = await question();
    const s = await startSession(db, S1, { round: "technical" }, NOW);
    expect(JSON.stringify(s)).not.toMatch(/Secret/);
    expect((await startSession(db, S1, { round: "hr" }, NOW)).id).toBe(s.id);
    await db.collection("interviewQuestions").updateOne({ _id: new ObjectId(qid) }, { $set: { title: "Edited later" } });
    await saveAnswer(db, "s1", { sessionId: s.id, questionId: qid, main: "My answer", followUp: "My follow-up" });
    const done = await submitSession(db, "s1", { sessionId: s.id }, NOW);
    expect(done.status).toBe("submitted");
    expect(done.questions[0]).toMatchObject({ title: "Placeholder technical question?", keyPoints: ["Secret point A", "Secret point B"], modelAnswer: "Secret model answer", answer: { main: "My answer" } });
    await expect(saveAnswer(db, "s1", { sessionId: s.id, questionId: qid, main: "late" })).rejects.toMatchObject({ status: 409 });
    expect((await submitSession(db, "s1", { sessionId: s.id }, NOW)).status).toBe("submitted");
    expect(await activeSession(db, "s1", NOW)).toBeNull();
  });

  it("rating needs submit and exactly the round's dimensions; never touches mastery", async () => {
    const qid = await question();
    const s = await startSession(db, S1, { round: "technical" }, NOW);
    await expect(rateSession(db, "s1", { sessionId: s.id, ratings: {} }, NOW)).rejects.toMatchObject({ status: 409 });
    await submitSession(db, "s1", { sessionId: s.id }, NOW);
    await expect(rateSession(db, "s1", { sessionId: s.id, ratings: { [qid]: { reasoning: 2, clarity: 2, examples: 2 } } }, NOW)).rejects.toMatchObject({ status: 400 });
    const before = await skillOverview(db, "s1");
    const r = await rateSession(db, "s1", { sessionId: s.id, ratings: { [qid]: { technical: 1, reasoning: 3, clarity: 3, examples: 2 } } }, NOW);
    expect(r.status).toBe("self_scored");
    expect(r.actions.map((a) => a.dimension)).toEqual(["Technical correctness", "Evidence and examples"]);
    expect(await skillOverview(db, "s1")).toEqual(before);
    const recent = await recentSessions(db, "s1");
    expect(recent[0].avg).toEqual({ technical: 1, reasoning: 3, clarity: 3, examples: 2 });
  });

  it("owner-only and no questions → 404", async () => {
    await expect(startSession(db, S1, { round: "technical" }, NOW)).rejects.toMatchObject({ status: 404, code: "no_questions" });
    await question();
    const s = await startSession(db, S1, { round: "technical" }, NOW);
    await expect(getSession(db, "s2", s.id, NOW)).rejects.toMatchObject({ status: 404 });
    await expect(submitSession(db, "s2", { sessionId: s.id }, NOW)).rejects.toMatchObject({ status: 404 });
  });

  it("next session prefers questions not seen before", async () => {
    const a = await question();
    const b = await question({ title: "Second placeholder question?" });
    const first = await startSession(db, S1, { round: "technical" }, NOW);
    expect(first.questions.map((q) => q.id).sort()).toEqual([a, b].sort());
    await submitSession(db, "s1", { sessionId: first.id }, NOW);
    const c = await question({ title: "Third placeholder question?" });
    const second = await startSession(db, S1, { round: "technical" }, new Date(NOW.getTime() + 60_000));
    expect(second.questions[0].id).toBe(c);
  });
});
