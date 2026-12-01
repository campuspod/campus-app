// F23 PodBrain skill mastery. Pure engine + server overview on a throwaway in-memory replica set.
// Test-only fixtures: quiz/problem documents below are placeholders, not content.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  BKT,
  bktUpdate,
  canonical,
  checkpointEvidence,
  dsaEvidence,
  dsaSkill,
  masteryFor,
  overview,
  quizEvidence,
  quizSkill,
  readiness,
  statusFor,
} from "@/lib/shared/mastery";
import { skillOverview } from "@/lib/server/mastery";
import { featureForPage } from "@/lib/shared/features";

const DAY = 86_400_000;
const T0 = new Date("2026-11-02T06:00:00Z");
const at = (days) => new Date(T0.getTime() + days * DAY);
const ev = (item, correct, days, over = {}) => ({ key: `${item}:${days}`, item, skill: "arrays", mode: "independent", learning: false, correct, at: at(days), ...over });

describe("BKT update", () => {
  it("matches the kit formula and clips", () => {
    const p = bktUpdate(0.25, { mode: "independent", correct: true });
    expect(p).toBeCloseTo((0.25 * 0.9) / (0.25 * 0.9 + 0.75 * 0.2), 6);
    expect(bktUpdate(0.25, { mode: "independent", correct: false })).toBeCloseTo((0.25 * 0.1) / (0.25 * 0.1 + 0.75 * 0.8), 6);
    let q = 0.25;
    for (let i = 0; i < 30; i++) q = bktUpdate(q, { mode: "independent", correct: true });
    expect(q).toBe(0.99);
  });
  it("applies the transition only after a learning opportunity", () => {
    const plain = bktUpdate(0.25, { mode: "independent", correct: true });
    const learn = bktUpdate(0.25, { mode: "independent", correct: true, learning: true });
    expect(learn).toBeCloseTo(plain + (1 - plain) * BKT.transition, 6);
  });
  it("ignores practice, unknown and infra observations", () => {
    for (const o of [{ mode: "practice", correct: true }, { mode: "independent", correct: null }, { mode: "independent", correct: true, infra: true }]) {
      expect(bktUpdate(0.4, o)).toBe(0.4);
    }
  });
});

describe("status rules", () => {
  it("needs 2 distinct items before any estimate", () => {
    expect(masteryFor([ev("a", true, 0)]).status).toBe("unknown");
    expect(masteryFor([ev("a", true, 0), ev("a", true, 1)]).status).toBe("unknown");
  });
  it("demonstrated needs p >= 0.85 and 3 distinct items; retained needs success 7+ days later", () => {
    expect(statusFor(0.9, 2, false)).toBe("developing");
    expect(statusFor(0.9, 3, false)).toBe("demonstrated");
    expect(statusFor(0.9, 3, true)).toBe("retained");
    expect(statusFor(0.5, 5, true)).toBe("emerging");
    const three = [ev("a", true, 0), ev("b", true, 0), ev("c", true, 1)];
    expect(masteryFor(three).status).toBe("demonstrated");
    expect(masteryFor([...three, ev("d", true, 8)]).status).toBe("retained");
  });
  it("same profile, different evidence → different status", () => {
    const strong = masteryFor([ev("a", true, 0), ev("b", true, 0), ev("c", true, 0)]);
    const weak = masteryFor([ev("a", false, 0), ev("b", false, 0), ev("c", true, 0)]);
    expect(strong.status).toBe("demonstrated");
    expect(weak.status).toBe("emerging");
    expect(weak.reason).toMatch(/1 of 3/);
  });
  it("replays are harmless and conflicting duplicates fail closed", () => {
    const e = ev("a", true, 0);
    expect(masteryFor([e, { ...e }]).p).toBe(masteryFor([e]).p);
    const { events, conflicts } = canonical([e, { ...e, correct: false }]);
    expect(conflicts).toBe(1);
    expect(events).toHaveLength(0);
  });
  it("review schedule: success → 1 then 3 days, miss → 1 day", () => {
    expect(masteryFor([ev("a", true, 0), ev("b", true, 0)]).reviewDue.getTime()).toBe(at(3).getTime());
    expect(masteryFor([ev("a", true, 0), ev("b", false, 2)]).reviewDue.getTime()).toBe(at(3).getTime());
  });
});

describe("evidence derivation", () => {
  const quiz = { _id: "q1", topic: "SQL joins", tags: [], questions: [{ id: "x", correctOptionId: "o1" }, { id: "y", correctOptionId: "o2" }, { id: "z", correctOptionId: "o3" }] };
  it("quiz: one independent event per question; unanswered is unknown", () => {
    expect(quizSkill(quiz)).toBe("sql-joins");
    const events = quizEvidence(quiz, { _id: "a1", status: "submitted", submittedAt: T0, answers: { x: "o1", y: "o9" } }, "sql-joins");
    expect(events.map((e) => e.correct)).toEqual([true, false, null]);
    expect(quizEvidence(quiz, { _id: "a1", status: "in_progress", answers: {} }, "sql-joins")).toEqual([]);
    expect(quizSkill({ topic: "Something unrelated", tags: [] })).toBeNull();
  });
  it("dsa: same-day submits are one observation; judge errors are ignored", () => {
    const p = { _id: "p1", topic: "Stack" };
    expect(dsaSkill(p)).toBe("data-structures");
    expect(dsaSkill({ topic: "Dynamic Programming" })).toBe("dynamic-programming");
    expect(dsaSkill({ topic: "Unheard Of" })).toBe("algorithms");
    const subs = [
      { kind: "submit", verdict: "wrong_answer", createdAt: at(0) },
      { kind: "submit", verdict: "accepted", createdAt: new Date(at(0).getTime() + 3600_000) },
      { kind: "run", verdict: "accepted", createdAt: at(1) },
      { kind: "submit", verdict: "judge_error", createdAt: at(2) },
    ];
    const events = dsaEvidence(subs, p, "data-structures");
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ correct: true, learning: true, mistakes: ["wrong_answer"], item: "dsa:p1" });
    expect(dsaEvidence([{ kind: "submit", verdict: "accepted", proctored: true, createdAt: at(0) }], p, "x")[0].learning).toBe(false);
  });
  it("checkpoints are practice and never raise mastery", () => {
    const cp = checkpointEvidence({ skill: "arrays", checkpoint: { correct: 5, total: 5 }, updatedAt: T0 });
    expect(cp[0].mode).toBe("practice");
    const m = masteryFor([...cp, ev("a", true, 0), ev("b", true, 0)]);
    expect(m.practice).toBe(1);
    expect(m.p).toBe(masteryFor([ev("a", true, 0), ev("b", true, 0)]).p);
  });
});

describe("readiness", () => {
  it("is hidden below 70% coverage or without DSA and programming", () => {
    const r = readiness([{ key: "arrays", status: "developing", p: 0.7 }]);
    expect(r.index).toBeNull();
    expect(r.coverage).toBe(30);
    const full = readiness([
      { key: "arrays", status: "developing", p: 0.7 },
      { key: "java", status: "developing", p: 0.8 },
      { key: "os", status: "developing", p: 0.6 },
      { key: "communication", status: "developing", p: 0.5 },
    ]);
    expect(full.coverage).toBe(75);
    expect(full.index).toBe(Math.round((70 * 30 + 80 * 20 + 60 * 15 + 50 * 10) / 75));
    expect(full.provisional).toBe(true);
    expect(readiness([{ key: "java", status: "unknown", p: 0.9 }]).rows.find((x) => x.key === "programming").score).toBeNull();
  });
  it("overview with no events is empty", () => {
    expect(overview([]).skills).toEqual([]);
  });
});

describe("routing", () => {
  it("the skills flag owns /skills", () => {
    expect(featureForPage("/skills")).toBe("skills");
  });
});

// ---------- server overview ----------
let replSet;
let client;
let db;
const COLS = ["quizzes", "quizAttempts", "dsaProblems", "dsaSubmissions", "learningProgress"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("mastery-tests");
  for (const c of COLS) await db.createCollection(c);
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

describe("skillOverview", () => {
  it("is empty for a student with no activity", async () => {
    const r = await skillOverview(db, "nobody");
    expect(r.skills).toEqual([]);
    expect(r.readiness.index).toBeNull();
  });

  it("derives only the signed-in student's evidence and never reads other students", async () => {
    const quizId = new ObjectId();
    await db.collection("quizzes").insertOne({
      _id: quizId,
      topic: "Hashing",
      tags: [],
      questions: ["a", "b", "c"].map((id) => ({ id, correctOptionId: `${id}1`, options: [] })),
    });
    await db.collection("quizAttempts").insertMany([
      { quizId, userId: "s1", status: "submitted", submittedAt: T0, answers: { a: "a1", b: "b1", c: "c1" } },
      { quizId, userId: "s2", status: "submitted", submittedAt: T0, answers: { a: "x", b: "x", c: "x" } },
      { quizId: new ObjectId(), userId: "s1", status: "in_progress", answers: {} },
    ]);
    const pid = new ObjectId();
    await db.collection("dsaProblems").insertOne({ _id: pid, topic: "Graphs", hiddenTests: [{ input: "secret", output: "secret" }] });
    await db.collection("dsaSubmissions").insertMany([
      { problemId: pid, userId: "s1", kind: "submit", verdict: "time_limit", createdAt: at(1) },
      { problemId: pid, userId: "s1", kind: "submit", verdict: "accepted", createdAt: new Date(at(1).getTime() + 60_000) },
      { problemId: pid, userId: "s1", kind: "submit", verdict: "judge_error", createdAt: at(2) },
    ]);
    await db.collection("learningProgress").insertOne({ userId: "s1", skill: "arrays", checkpoint: { correct: 4, total: 5 }, updatedAt: T0 });

    const s1 = await skillOverview(db, "s1");
    const hashing = s1.skills.find((s) => s.key === "hashing");
    expect(hashing).toMatchObject({ items: 3, correctItems: 3, status: "demonstrated" });
    const trees = s1.skills.find((s) => s.key === "trees");
    expect(trees).toMatchObject({ items: 1, status: "unknown", mistakes: { time_limit: 1 } });
    expect(s1.skills.find((s) => s.key === "arrays")).toMatchObject({ items: 0, practice: 1, status: "unknown" });
    expect(s1.sources).toEqual({ quizzes: 1, dsaSubmits: 3, checkpoints: 1, recalls: 0 });

    const s2 = await skillOverview(db, "s2");
    expect(s2.skills).toHaveLength(1);
    expect(s2.skills[0]).toMatchObject({ key: "hashing", correctItems: 0, status: "emerging" });
    expect(JSON.stringify(s1)).not.toContain("secret");
  });
});
