// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { periodOf, periodRange, shiftPeriod } from "@/lib/shared/periods";
import { collegeStandings, computeStudentPoints, publishStandings, rankRows, studentStandings } from "@/lib/server/rankings";
import { awardWinner, myRewardProgress, publishReward, reviewCandidates, saveReward } from "@/lib/server/rewards";

let replSet;
let client;
let db;
const COLS = ["user", "profiles", "colleges", "quizAttempts", "dsaSubmissions", "dsaProblems", "rankingSnapshots", "rewards", "auditLog", "notifications", "notificationPrefs"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("ranking-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("rankingSnapshots").createIndex({ period: 1, kind: 1, scope: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

const now = periodOf();
const last = shiftPeriod(now, -1);
const inPeriod = (p, offsetMs = 3600_000) => new Date(periodRange(p)[0].getTime() + offsetMs);

async function college(name) {
  return String((await db.collection("colleges").insertOne({ name, status: "approved", domains: [`${name.toLowerCase()}.invalid`] })).insertedId);
}

async function student(name, collegeId, { profile = true } = {}) {
  const id = String((await db.collection("user").insertOne({ name, collegeId, roles: ["student"] })).insertedId);
  if (profile) await db.collection("profiles").insertOne({ _id: id, name, completedAt: new Date() });
  return { id, collegeId, name };
}

async function quiz(userId, score, at) {
  await db.collection("quizAttempts").insertOne({ userId, status: "submitted", score, total: 5, submittedAt: at });
}

async function problem(difficulty) {
  return (await db.collection("dsaProblems").insertOne({ difficulty })).insertedId;
}

async function accepted(userId, problemId, at, verdict = "accepted", kind = "submit") {
  await db.collection("dsaSubmissions").insertOne({ userId, problemId, kind, verdict, createdAt: at });
}

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

describe("periods", () => {
  it("uses IST month boundaries", () => {
    const [start, end] = periodRange("2026-11");
    expect(start.toISOString()).toBe("2026-10-31T18:30:00.000Z");
    expect(end.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(periodOf(new Date("2026-10-31T18:30:00.000Z"))).toBe("2026-11");
    expect(periodOf(new Date("2026-10-31T18:29:59.000Z"))).toBe("2026-10");
  });

  it("ranks ties together", () => {
    expect(rankRows([{ points: 9 }, { points: 9 }, { points: 4 }]).map((r) => r.rank)).toEqual([1, 1, 3]);
  });
});

describe("points", () => {
  it("counts quiz ×10, first DSA acceptance by difficulty, only in-period and only verified-college students", async () => {
    const c1 = await college("Alpha");
    const a = await student("Asha", c1);
    const b = await student("Bilal", c1);
    const loner = await student("No College", null);
    const hard = await problem("hard");
    const easy = await problem("easy");
    await quiz(a.id, 4, inPeriod(now)); // 40
    await quiz(a.id, 3, inPeriod(last)); // other month: ignored
    await accepted(a.id, hard, inPeriod(now)); // 80
    await accepted(a.id, hard, inPeriod(now, 7200_000)); // second acceptance: ignored
    await accepted(b.id, easy, inPeriod(last)); // first acceptance last month
    await accepted(b.id, easy, inPeriod(now)); // re-accepted this month: ignored
    await accepted(b.id, easy, inPeriod(now), "wrong_answer");
    await accepted(b.id, hard, inPeriod(now), "accepted", "run"); // runs never count
    await quiz(b.id, 2, inPeriod(now)); // 20
    await quiz(loner.id, 5, inPeriod(now)); // excluded (no college)
    const rows = await computeStudentPoints(db, now);
    expect(rows.map((r) => [r.name, r.quiz, r.dsa, r.points, r.rank])).toEqual([
      ["Asha", 40, 80, 120, 1],
      ["Bilal", 20, 0, 20, 2],
    ]);
    expect((await computeStudentPoints(db, last)).map((r) => [r.name, r.points])).toEqual([
      ["Bilal", 20],
      ["Asha", 30],
    ].sort((x, y) => y[1] - x[1]));
  });
});

describe("standings", () => {
  it("scopes to my college and India, totals colleges", async () => {
    const c1 = await college("Alpha");
    const c2 = await college("Beta");
    const a = await student("Asha", c1);
    const b = await student("Bilal", c2);
    const c = await student("Chen", c2);
    await quiz(a.id, 5, inPeriod(now));
    await quiz(b.id, 3, inPeriod(now));
    await quiz(c.id, 4, inPeriod(now));
    const india = await studentStandings(db, { id: b.id, collegeId: c2 }, { scope: "india" });
    expect(india.rows.map((r) => r.name)).toEqual(["Asha", "Chen", "Bilal"]);
    expect(india.me).toMatchObject({ name: "Bilal", rank: 3 });
    const mine = await studentStandings(db, { id: b.id, collegeId: c2 }, { scope: "college" });
    expect(mine.rows.map((r) => [r.name, r.rank])).toEqual([
      ["Chen", 1],
      ["Bilal", 2],
    ]);
    expect((await collegeStandings(db)).rows.map((r) => [r.name, r.points])).toEqual([
      ["Beta", 70],
      ["Alpha", 50],
    ]);
  });

  it("publishes immutable snapshots once and serves past months from them", async () => {
    const c1 = await college("Alpha");
    const a = await student("Asha", c1);
    await quiz(a.id, 5, inPeriod(last));
    expect((await studentStandings(db, a, { period: last })).published).toBe(false);
    await publishStandings(client, db, "admin-1", last);
    expect((await failure(publishStandings(client, db, "admin-1", last))).code).toBe("already_published");
    expect((await failure(publishStandings(client, db, "admin-1", shiftPeriod(now, 2)))).code).toBe("future");
    // BUG-E2E-RANK-01 regression: the running month can't be frozen.
    expect((await failure(publishStandings(client, db, "admin-1", now))).code).toBe("month_not_over");
    const past = await studentStandings(db, a, { period: last, scope: "college" });
    expect(past.rows[0]).toMatchObject({ name: "Asha", points: 50 });
    // New activity after publishing doesn't change the snapshot.
    await quiz(a.id, 5, inPeriod(last, 7200_000));
    expect((await studentStandings(db, a, { period: last })).rows[0].points).toBe(50);
    expect((await collegeStandings(db, { period: last })).rows[0]).toMatchObject({ name: "Alpha", points: 50 });
    expect(await db.collection("auditLog").countDocuments({ action: "rankings.publish" })).toBe(1);
  });
});

describe("rewards", () => {
  it("awards one eligible winner per month from published standings, with audit and notification", async () => {
    const c1 = await college("Alpha");
    const top = await student("Top No Profile", c1, { profile: false });
    const second = await student("Second", c1);
    await db.collection("quizAttempts").insertMany([
      { userId: top.id, status: "submitted", score: 5, total: 5, submittedAt: inPeriod(last) },
      { userId: second.id, status: "submitted", score: 3, total: 5, submittedAt: inPeriod(last) },
    ]);
    await saveReward(db, last, { title: "Test reward", description: "A reward used only by tests.", eligibility: "Verified college and completed profile." });
    expect((await failure(awardWinner(db, "admin-1", last, second.id))).code).toBe("no_reward");
    await publishReward(db, last);
    expect((await failure(awardWinner(db, "admin-1", last, second.id))).code).toBe("not_published");
    await publishStandings(client, db, "admin-1", last);
    const review = await reviewCandidates(db, last);
    expect(review.rows.map((r) => [r.name, r.eligible])).toEqual([
      ["Top No Profile", false],
      ["Second", true],
    ]);
    expect((await failure(awardWinner(db, "admin-1", last, top.id))).code).toBe("ineligible");
    await awardWinner(db, "admin-1", last, second.id);
    expect((await failure(awardWinner(db, "admin-1", last, second.id))).code).toBe("already_awarded");
    expect((await failure(saveReward(db, last, { title: "x", description: "y", eligibility: "z" }))).code).toBe("awarded");
    expect(await db.collection("auditLog").countDocuments({ action: "reward.award" })).toBe(1);
    expect(await db.collection("notifications").countDocuments({ userId: second.id, type: "reward_awarded" })).toBe(1);
  });

  it("reports progress and points to first place", async () => {
    const c1 = await college("Alpha");
    const a = await student("Asha", c1);
    const b = await student("Bilal", c1);
    await quiz(a.id, 5, inPeriod(now));
    await quiz(b.id, 2, inPeriod(now));
    expect(await myRewardProgress(db, b)).toMatchObject({ rank: 2, points: 20, toFirst: 30 });
    expect(await myRewardProgress(db, a)).toMatchObject({ rank: 1, points: 50, toFirst: 0 });
    const outsider = await student("New", c1);
    expect(await myRewardProgress(db, outsider)).toMatchObject({ rank: null, points: 0, toFirst: 50 });
  });
});
