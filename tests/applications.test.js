// F26 eligibility + application tracking. Pure rules + server flows on a throwaway in-memory replica set.
// Test-only data: organisation names and links are placeholders, not real postings.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { evaluateEligibility, hasRules } from "@/lib/shared/eligibility";
import { nextStage, stageChangeNeedsReason } from "@/lib/shared/opportunity-options";
import { getApplication, getDetails, myApplications, saveDetails, trackApplication } from "@/lib/server/applications";
import { itemCreateSchema, opportunityStudentSchema } from "@/lib/server/schemas";
import { featureForApi } from "@/lib/shared/features";

const RULES = { minCgpa: 7, batches: [2026, 2027], branches: ["cse", "it"], maxBacklogs: 0 };

describe("eligibility (AC-16)", () => {
  it("is unknown when a mandatory value is missing", () => {
    const r = evaluateEligibility(RULES, { cgpa: 8, batch: 2026, branch: null, backlogs: 0 });
    expect(r.status).toBe("unknown");
    expect(r.checks.find((c) => c.rule === "branch").ok).toBeNull();
  });
  it("is ineligible when any known value fails, even with unknowns", () => {
    expect(evaluateEligibility(RULES, { cgpa: 6.5 }).status).toBe("ineligible");
    expect(evaluateEligibility(RULES, { cgpa: 8, batch: 2026, branch: "cse", backlogs: 1 }).status).toBe("ineligible");
    expect(evaluateEligibility(RULES, { cgpa: 8, batch: 2025, branch: "cse", backlogs: 0 }).status).toBe("ineligible");
  });
  it("is eligible only when every rule is met", () => {
    expect(evaluateEligibility(RULES, { cgpa: 7, batch: 2027, branch: "it", backlogs: 0 }).status).toBe("eligible");
  });
  it("reports 'none' when the posting has no structured rules", () => {
    expect(hasRules({ minCgpa: null, batches: [], branches: [], maxBacklogs: null })).toBe(false);
    expect(evaluateEligibility({}, { cgpa: 9 })).toEqual({ status: "none", checks: [] });
    expect(evaluateEligibility({ maxBacklogs: 0 }, { backlogs: 0 }).status).toBe("eligible");
  });
});

describe("stages", () => {
  it("next step needs no reason; skips, going back and final changes do", () => {
    expect(nextStage(null)).toBe("interested");
    expect(nextStage("interview")).toBe("offer");
    expect(nextStage("offer")).toBe("accepted");
    expect(nextStage("rejected")).toBeNull();
    expect(stageChangeNeedsReason("applied", "oa")).toBe(false);
    expect(stageChangeNeedsReason("applied", "interview")).toBe(true);
    expect(stageChangeNeedsReason("interview", "applied")).toBe(true);
    expect(stageChangeNeedsReason("oa", "rejected")).toBe(false);
    expect(stageChangeNeedsReason("rejected", "interview")).toBe(true);
    expect(stageChangeNeedsReason(null, "applied")).toBe(false);
    expect(stageChangeNeedsReason(null, "offer")).toBe(true);
  });
});

describe("schemas", () => {
  const base = {
    title: "Test Posting",
    organization: "Test Org",
    type: "internship",
    workMode: "remote",
    location: "Remote",
    description: "A placeholder description for tests only.",
    applyLink: "https://example.com/apply",
    sourceLink: "https://example.com/source",
    audience: "all",
    startsAt: "2026-11-01T00:00:00.000Z",
    endsAt: "2026-12-01T00:00:00.000Z",
  };
  it("parses explicit rules from form strings and checks the branch allowlist", () => {
    const r = itemCreateSchema("opportunities").safeParse({ values: { ...base, minCgpa: "7.5", batches: "2026, 2027", branches: "CSE, it", maxBacklogs: "0" } });
    expect(r.success).toBe(true);
    expect(r.data.values).toMatchObject({ minCgpa: 7.5, batches: [2026, 2027], branches: ["cse", "it"], maxBacklogs: 0 });
    const none = itemCreateSchema("opportunities").parse({ values: { ...base, minCgpa: "", batches: "", branches: "", maxBacklogs: "" } });
    expect(none.values).toMatchObject({ minCgpa: null, batches: [], branches: [], maxBacklogs: null });
    expect(itemCreateSchema("opportunities").safeParse({ values: { ...base, branches: "astrology" } }).success).toBe(false);
    expect(itemCreateSchema("opportunities").safeParse({ values: { ...base, minCgpa: "11" } }).success).toBe(false);
    expect(itemCreateSchema("opportunities").safeParse({ values: { ...base, maxBacklogs: "1.5" } }).success).toBe(false);
    expect(itemCreateSchema("opportunities").safeParse({ values: { ...base, batches: "nineteen" } }).success).toBe(false);
  });
  it("students can't send a verification field; the flag covers the API", () => {
    const id = "0123456789abcdef01234567";
    expect(opportunityStudentSchema.safeParse({ action: "track", opportunityId: id, stage: "applied" }).success).toBe(true);
    expect(opportunityStudentSchema.safeParse({ action: "track", opportunityId: id, stage: "applied", verified: true }).success).toBe(false);
    expect(opportunityStudentSchema.safeParse({ action: "track", opportunityId: id, stage: "hired" }).success).toBe(false);
    expect(opportunityStudentSchema.safeParse({ action: "details", values: { cgpa: "", batch: "", branch: "", backlogs: "" } }).data.values).toEqual({ cgpa: null, batch: null, branch: null, backlogs: null });
    expect(featureForApi("/api/opportunities")).toBe("opportunities");
  });
});

let replSet;
let client;
let db;
const COLS = ["opportunities", "applications", "studentEligibility"];
const NOW = new Date("2026-11-10T06:00:00Z");
const S1 = { id: "s1", collegeId: null };
const S2 = { id: "s2", collegeId: null };

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("applications-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("applications").createIndex({ userId: 1, opportunityId: 1 }, { unique: true });
  await db.collection("studentEligibility").createIndex({ userId: 1 }, { unique: true });
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function posting(over = {}) {
  const { insertedId } = await db.collection("opportunities").insertOne({
    title: "Test Posting",
    organization: "Test Org",
    type: "internship",
    workMode: "remote",
    location: "Remote",
    description: "Placeholder",
    applyLink: "https://example.com/apply",
    sourceLink: "https://example.com/source",
    audience: "all",
    status: "published",
    startsAt: new Date("2026-11-01T00:00:00Z"),
    endsAt: new Date("2026-12-01T00:00:00Z"),
    ...RULES,
    ...over,
  });
  return String(insertedId);
}

describe("server", () => {
  it("saves self-reported details per student", async () => {
    expect(await getDetails(db, "s1")).toEqual({ cgpa: null, batch: null, branch: null, backlogs: null });
    await saveDetails(db, "s1", { cgpa: 8.2, batch: 2026, branch: "cse", backlogs: 0 });
    expect(await getDetails(db, "s1")).toMatchObject({ cgpa: 8.2, branch: "cse" });
    expect((await getDetails(db, "s2")).cgpa).toBeNull();
  });

  it("tracks stages with append-only history and reasons", async () => {
    const id = await posting();
    let a = await trackApplication(db, S1, { opportunityId: id, stage: "interested" }, NOW);
    expect(a).toMatchObject({ stage: "interested", verified: false, next: "applied" });
    a = await trackApplication(db, S1, { opportunityId: id, stage: "applied" }, NOW);
    await expect(trackApplication(db, S1, { opportunityId: id, stage: "applied" }, NOW)).rejects.toMatchObject({ status: 409 });
    await expect(trackApplication(db, S1, { opportunityId: id, stage: "interview" }, NOW)).rejects.toMatchObject({ status: 400, code: "reason_required" });
    a = await trackApplication(db, S1, { opportunityId: id, stage: "interview", reason: "No online test for this role" }, NOW);
    expect(a.history.map((h) => h.to)).toEqual(["interested", "applied", "interview"]);
    expect(a.history[2].reason).toBe("No online test for this role");
    expect(await db.collection("applications").countDocuments()).toBe(1);
  });

  it("a student change resets a placement-office verification", async () => {
    const id = await posting();
    await trackApplication(db, S1, { opportunityId: id, stage: "applied" }, NOW);
    await db.collection("applications").updateOne({ userId: "s1" }, { $set: { verification: { status: "verified", by: "tpo", at: NOW } } });
    expect((await getApplication(db, "s1", id)).verified).toBe(true);
    await trackApplication(db, S1, { opportunityId: id, stage: "oa" }, NOW);
    expect((await getApplication(db, "s1", id)).verified).toBe(false);
  });

  it("refuses postings the student can't see and keeps each student's list private", async () => {
    const hidden = await posting({ audience: String(new ObjectId()) });
    await expect(trackApplication(db, S1, { opportunityId: hidden, stage: "interested" }, NOW)).rejects.toMatchObject({ status: 404 });
    const draft = await posting({ status: "draft" });
    await expect(trackApplication(db, S1, { opportunityId: draft, stage: "interested" }, NOW)).rejects.toMatchObject({ status: 404 });
    const id = await posting();
    await trackApplication(db, S1, { opportunityId: id, stage: "applied" }, NOW);
    expect(await myApplications(db, S2, NOW)).toEqual([]);
    const mine = await myApplications(db, S1, NOW);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ title: "Test Posting", stage: "applied" });
  });
});
