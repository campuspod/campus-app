// Proctored attempts. Throwaway in-memory MongoDB; the "judge" is a fake fetch
// that exists only in this test file. All data here is test-only.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { createProblem, setProblemStatus } from "@/lib/server/dsa";
import { attemptEvent, openAttempt, startAttempt, submitAttempt } from "@/lib/server/dsa-attempts";
import { dsaCreateSchema, dsaStudentSchema } from "@/lib/server/schemas";

let server;
let client;
let db;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("attempt-tests");
  await db.collection("dsaDrafts").createIndex({ problemId: 1, userId: 1, language: 1 }, { unique: true });
  await db.collection("dsaAttempts").createIndex({ userId: 1, problemId: 1 }, { unique: true, partialFilterExpression: { open: true } });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of ["dsaProblems", "dsaDrafts", "dsaSubmissions", "dsaAttempts", "auditLog"]) await db.collection(c).deleteMany({});
});

async function problem() {
  const values = dsaCreateSchema.parse({
    values: {
      title: "Test Echo",
      topic: "Strings",
      difficulty: "easy",
      companies: [],
      statement: "Echo the input back exactly.",
      examples: [{ input: "abc", output: "abc", explanation: "" }],
      languages: ["python", "java"],
      timeLimitMs: 2000,
      sampleTests: [{ input: "abc", output: "abc" }],
      hiddenTests: [{ input: "HIDDEN-1", output: "HIDDEN-1" }],
    },
  }).values;
  const id = await createProblem(db, "admin-1", values);
  await setProblemStatus(db, "admin-1", id, "publish");
  return id;
}

let judgeCalls = 0;
/** Fake judge: verdict from the code text; optional delay to force overlap. */
const judge = (mode = "ok", delayMs = 0) => ({
  ready: true,
  url: "https://judge.test.invalid",
  token: "test-token",
  fetchImpl: async (_u, init) => {
    judgeCalls += 1;
    const job = JSON.parse(init.body);
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (mode === "down") return { ok: false, status: 502 };
    return { ok: true, json: async () => ({ verdict: "accepted", results: job.tests.map(() => ({ ok: true })) }) };
  },
});

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

const submit = (user, pid, a, key, code = "print(input())", opts = judge()) => submitAttempt(db, user, pid, { attemptId: a.id, submitKey: key, language: "python", code }, opts);

describe("schema", () => {
  it("validates attempt actions and proctored submits", () => {
    const id = "a".repeat(24);
    expect(dsaStudentSchema.safeParse({ action: "attempt", op: "start", language: "python" }).success).toBe(true);
    expect(dsaStudentSchema.safeParse({ action: "attempt", op: "start" }).success).toBe(false);
    expect(dsaStudentSchema.safeParse({ action: "attempt", op: "pause", attemptId: id, reason: "hidden" }).success).toBe(true);
    expect(dsaStudentSchema.safeParse({ action: "attempt", op: "pause" }).success).toBe(false);
    expect(dsaStudentSchema.safeParse({ action: "attempt", op: "pause", attemptId: id, reason: "teleport" }).success).toBe(false);
    expect(dsaStudentSchema.safeParse({ action: "submit", language: "python", code: "x", attemptId: id }).success).toBe(false);
    expect(dsaStudentSchema.safeParse({ action: "submit", language: "python", code: "x", attemptId: id, submitKey: "key-12345678" }).success).toBe(true);
    expect(dsaStudentSchema.safeParse({ action: "run", language: "python", code: "x", attemptId: id }).success).toBe(false);
    expect(dsaStudentSchema.safeParse({ action: "draft", language: "python", code: "x" }).success).toBe(true);
  });
});

describe("start", () => {
  it("refuses without a judge and records nothing", async () => {
    const pid = await problem();
    expect((await failure(startAttempt(db, "u1", pid, "python", { ready: false }))).status).toBe(503);
    expect(await db.collection("dsaAttempts").countDocuments()).toBe(0);
  });

  it("creates one open attempt per student and problem, even under concurrent starts", async () => {
    const pid = await problem();
    const all = await Promise.all(Array.from({ length: 5 }, () => startAttempt(db, "u1", pid, "python", { ready: true })));
    expect(new Set(all.map((a) => a.id)).size).toBe(1);
    expect(all.filter((a) => a.created)).toHaveLength(1);
    expect(await db.collection("dsaAttempts").countDocuments()).toBe(1);
    expect((await openAttempt(db, "u1", pid)).id).toBe(all[0].id);
    expect(await openAttempt(db, "u2", pid)).toBeNull();
    expect((await failure(startAttempt(db, "u1", pid, "cpp", { ready: true }))).status).toBe(400);
  });
});

describe("events", () => {
  it("pauses once per episode, resumes, and persists every event", async () => {
    const pid = await problem();
    const a = await startAttempt(db, "u1", pid, "python", { ready: true });
    expect((await attemptEvent(db, "u1", pid, a.id, "pause", "fullscreen_exit")).status).toBe("paused");
    await attemptEvent(db, "u1", pid, a.id, "pause", "hidden"); // same episode → no-op
    expect((await attemptEvent(db, "u1", pid, a.id, "resume")).status).toBe("active");
    await attemptEvent(db, "u1", pid, a.id, "resume"); // no-op
    await attemptEvent(db, "u1", pid, a.id, "pause", "hidden");
    const doc = await db.collection("dsaAttempts").findOne({});
    expect(doc.events.map((e) => [e.type, e.reason ?? null])).toEqual([
      ["start", null],
      ["pause", "fullscreen_exit"],
      ["resume", null],
      ["pause", "hidden"],
    ]);
    expect(doc.counts).toEqual({ pauses: 2, fullscreenExits: 1, hidden: 1 });
  });

  it("only the owner can act; cancel works while paused and ends the attempt", async () => {
    const pid = await problem();
    const a = await startAttempt(db, "u1", pid, "python", { ready: true });
    expect((await failure(attemptEvent(db, "u2", pid, a.id, "cancel"))).status).toBe(404);
    expect((await failure(attemptEvent(db, "u1", "b".repeat(24), a.id, "cancel"))).status).toBe(404);
    await attemptEvent(db, "u1", pid, a.id, "pause", "hidden");
    expect((await attemptEvent(db, "u1", pid, a.id, "cancel")).status).toBe("cancelled");
    expect(await openAttempt(db, "u1", pid)).toBeNull();
    expect((await failure(attemptEvent(db, "u1", pid, a.id, "resume"))).code).toBe("attempt_ended");
    expect((await failure(submit("u1", pid, a, "key-after-cancel"))).code).toBe("attempt_ended");
    // A new attempt can start after the old one ended.
    expect((await startAttempt(db, "u1", pid, "python", { ready: true })).created).toBe(true);
  });
});

describe("submit", () => {
  it("rejects foreign and paused attempts", async () => {
    const pid = await problem();
    const a = await startAttempt(db, "u1", pid, "python", { ready: true });
    expect((await failure(submit("u2", pid, a, "key-foreign-1"))).status).toBe(404);
    await attemptEvent(db, "u1", pid, a.id, "pause", "fullscreen_exit");
    expect((await failure(submit("u1", pid, a, "key-paused-1"))).code).toBe("attempt_paused");
    expect(await db.collection("dsaSubmissions").countDocuments()).toBe(0);
  });

  it("judges once, ends the attempt, and replays the stored result for the same key", async () => {
    const pid = await problem();
    const a = await startAttempt(db, "u1", pid, "python", { ready: true });
    const r = await submit("u1", pid, a, "key-success-1");
    expect(r).toMatchObject({ verdict: "accepted", passed: 2, total: 2, attempt: { status: "submitted" } });
    const again = await submit("u1", pid, a, "key-success-1");
    expect(again.replayed).toBe(true);
    expect(again.id).toBe(r.id);
    expect((await failure(submit("u1", pid, a, "key-other-22"))).code).toBe("attempt_ended");
    const subs = await db.collection("dsaSubmissions").find({}).toArray();
    expect(subs).toHaveLength(1);
    expect(subs[0]).toMatchObject({ kind: "submit", proctored: true, verdict: "accepted" });
    expect(String(subs[0].attemptId)).toBe(a.id);
    const doc = await db.collection("dsaAttempts").findOne({});
    expect(doc.open).toBeUndefined();
    expect(doc.events.map((e) => e.type)).toEqual(["start", "submit"]);
  });

  it("concurrent clicks judge once", async () => {
    const pid = await problem();
    const a = await startAttempt(db, "u1", pid, "python", { ready: true });
    judgeCalls = 0;
    const slow = judge("ok", 150);
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => submit("u1", pid, a, "key-race-0001", "print(input())", slow)));
    expect(judgeCalls).toBe(1);
    expect(await db.collection("dsaSubmissions").countDocuments()).toBe(1);
    expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((x) => x.status === "rejected").every((x) => x.reason.code === "submit_in_progress")).toBe(true);
  });

  it("a failed submission keeps the attempt open (code saved as draft) and allows a retry", async () => {
    const pid = await problem();
    const a = await startAttempt(db, "u1", pid, "python", { ready: true });
    const code = "print(input())  # my work";
    const down = await submit("u1", pid, a, "key-fail-0001", code, judge("down"));
    expect(down.verdict).toBe("judge_error");
    expect(down.attempt.status).toBe("active");
    expect((await db.collection("dsaDrafts").findOne({})).code).toBe(code);
    const unconfigured = await failure(submit("u1", pid, a, "key-fail-0002", code, { ready: false }));
    expect(unconfigured.status).toBe(503);
    expect((await openAttempt(db, "u1", pid)).status).toBe("active");
    const ok = await submit("u1", pid, a, "key-fail-0003", code);
    expect(ok.attempt.status).toBe("submitted");
    const doc = await db.collection("dsaAttempts").findOne({});
    expect(doc.events.map((e) => e.type)).toEqual(["start", "submit_failed", "submit_failed", "submit"]);
    expect(await db.collection("dsaSubmissions").countDocuments({ verdict: "accepted" })).toBe(1);
  });
});
