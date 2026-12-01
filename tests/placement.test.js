// F28 placement office. Pure CSV/suppression + server flows on a throwaway in-memory replica set.
// Test-only fixtures: organisations, links and names below are placeholders, not real data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { parseCsv } from "@/lib/shared/csv";
import { suppress, suppressOne } from "@/lib/shared/suppression";
import { cohortFunnel, decideVerification, importDrives, parseApplyBy, previewDrives, upcomingDeadlines, verificationQueue } from "@/lib/server/placement";
import { getApplication, requestVerification, trackApplication } from "@/lib/server/applications";
import { opportunityStudentSchema, placementActionSchema } from "@/lib/server/schemas";

const NOW = new Date("2026-11-10T06:00:00Z");
const HEADER = "external_id,title,organization,type,work_mode,location,apply_link,source_link,apply_by,description,compensation,eligibility_text,min_cgpa,batches,branches,max_backlogs";
const row = (id, over = {}) => {
  const v = {
    title: "Test Drive Role",
    organization: "Test Org",
    type: "job",
    work_mode: "onsite",
    location: "Test City",
    apply_link: "https://example.com/apply",
    source_link: "https://example.com/notice",
    apply_by: "2026-11-20",
    description: '"Placeholder description, with a comma, for tests only."',
    compensation: "",
    eligibility_text: "",
    min_cgpa: "7",
    batches: '"2026, 2027"',
    branches: '"cse, it"',
    max_backlogs: "0",
    ...over,
  };
  return [id, v.title, v.organization, v.type, v.work_mode, v.location, v.apply_link, v.source_link, v.apply_by, v.description, v.compensation, v.eligibility_text, v.min_cgpa, v.batches, v.branches, v.max_backlogs].join(",");
};

describe("pure", () => {
  it("parses quoted CSV with escapes, CRLF and BOM; never evaluates", () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\n=SUM(1),\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
      ["=SUM(1)", ""],
    ]);
    expect(() => parseCsv('a,"b')).toThrow();
  });
  it("suppresses small cells, plus one complementary cell", () => {
    expect(suppress({ a: 25, b: 3, c: 12, d: 0 })).toEqual({ a: 25, b: "<10", c: "suppressed", d: 0 });
    expect(suppress({ a: 25, b: 3, c: 4 })).toEqual({ a: 25, b: "<10", c: "<10" });
    expect(suppress({ a: 25, b: 0 })).toEqual({ a: 25, b: 0 });
    expect(suppressOne(9)).toBe("<10");
    expect(suppressOne(0)).toBe(0);
  });
  it("apply_by is India time", () => {
    expect(parseApplyBy("2026-12-20").toISOString()).toBe("2026-12-20T18:29:00.000Z");
    expect(parseApplyBy("2026-12-20 17:00").toISOString()).toBe("2026-12-20T11:30:00.000Z");
    expect(parseApplyBy("20/12/2026")).toBeNull();
  });
  it("schemas", () => {
    expect(placementActionSchema.safeParse({ action: "decide", applicationId: "0".repeat(24), decision: "verify", note: "ok" }).success).toBe(false);
    expect(placementActionSchema.safeParse({ action: "preview", csv: "a" }).success).toBe(true);
    expect(opportunityStudentSchema.safeParse({ action: "request_verification", opportunityId: "0".repeat(24) }).success).toBe(true);
  });
});

let replSet;
let client;
let db;
const COLS = ["opportunities", "applications", "auditLog", "user", "studentEligibility"];
const C1 = new ObjectId();
const C2 = new ObjectId();
const FAC = "fac-1";

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("placement-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("opportunities").createIndex({ audience: 1, externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $type: "string" } } });
  await db.collection("applications").createIndex({ userId: 1, opportunityId: 1 }, { unique: true });
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function students(n, collegeId) {
  const docs = Array.from({ length: n }, (_, i) => ({ _id: new ObjectId(), name: `Test Student ${i}`, collegeId: String(collegeId) }));
  await db.collection("user").insertMany(docs);
  return docs.map((d) => ({ id: String(d._id), collegeId: String(collegeId) }));
}

describe("drives import", () => {
  it("previews per-row errors and duplicates; imports all-or-nothing for this college only", async () => {
    const bad = [HEADER, row("D1"), row("D1"), row("D2", { type: "gig", apply_by: "2026-01-01" }), row("D3", { branches: "astrology" })].join("\n");
    const p = await previewDrives(db, String(C1), bad, NOW);
    expect(p.ok).toBe(false);
    expect(p.rows[0].errors).toEqual([]);
    expect(p.rows[1].duplicate).toBe("repeated in this file");
    expect(p.rows[2].errors.join(" ")).toMatch(/apply_by/);
    expect(p.rows[2].errors.join(" ")).toMatch(/type/);
    expect(p.rows[3].errors.join(" ")).toMatch(/Branches/);
    await expect(importDrives(client, db, FAC, String(C1), bad, NOW)).rejects.toMatchObject({ status: 400 });
    expect(await db.collection("opportunities").countDocuments()).toBe(0);

    const good = [HEADER, row("D1"), row("D2")].join("\n");
    const r = await importDrives(client, db, FAC, String(C1), good, NOW);
    expect(r.imported).toBe(2);
    const docs = await db.collection("opportunities").find().toArray();
    expect(docs.every((d) => d.audience === String(C1) && d.status === "published" && d.source === "college_csv")).toBe(true);
    expect(docs[0]).toMatchObject({ minCgpa: 7, batches: [2026, 2027], branches: ["cse", "it"], maxBacklogs: 0 });
    expect(docs[0].description).toBe("Placeholder description, with a comma, for tests only.");
    expect(await db.collection("auditLog").countDocuments({ action: "college.drives_import" })).toBe(1);

    const again = await previewDrives(db, String(C1), good, NOW);
    expect(again.rows[0].duplicate).toBe("already imported");
    expect((await previewDrives(db, String(C2), good, NOW)).ok).toBe(true);
  });

  it("rejects bad headers and empty files", async () => {
    await expect(previewDrives(db, String(C1), "title,organization\nx,y", NOW)).rejects.toMatchObject({ code: "bad_header" });
    await expect(previewDrives(db, String(C1), HEADER, NOW)).rejects.toMatchObject({ code: "empty" });
  });
});

describe("funnel, deadlines, verification", () => {
  it("funnel counts only this college with suppression", async () => {
    await importDrives(client, db, FAC, String(C1), [HEADER, row("D1")].join("\n"), NOW);
    const opp = await db.collection("opportunities").findOne();
    const c1 = await students(12, C1);
    const c2 = await students(3, C2);
    for (const s of c1.slice(0, 11)) await trackApplication(db, s, { opportunityId: String(opp._id), stage: "applied" }, NOW);
    await trackApplication(db, c1[11], { opportunityId: String(opp._id), stage: "interested" }, NOW);
    for (const s of c2) await db.collection("applications").insertOne({ userId: s.id, opportunityId: opp._id, stage: "offer", verification: { status: "verified" } });
    const f = await cohortFunnel(db, String(C1));
    expect(f.students).toBe(12);
    expect(f.totals.applied).toBe("suppressed");
    expect(f.totals.interested).toBe("<10");
    expect(f.totals.offer).toBe(0);
    expect(f.tracking).toBe(12);
    const d = await upcomingDeadlines(db, String(C1), NOW);
    expect(d).toHaveLength(1);
    expect(d[0].tracking).toBe(12);
    expect(await upcomingDeadlines(db, String(C2), NOW)).toEqual([]);
  });

  it("AC-17: only requested, own-college applications can be verified; student changes reset it", async () => {
    await importDrives(client, db, FAC, String(C1), [HEADER, row("D1")].join("\n"), NOW);
    const oid = String((await db.collection("opportunities").findOne())._id);
    const [s1] = await students(1, C1);
    await trackApplication(db, s1, { opportunityId: oid, stage: "interested" }, NOW);
    await expect(requestVerification(db, s1, oid, NOW)).rejects.toMatchObject({ code: "not_verifiable" });
    await trackApplication(db, s1, { opportunityId: oid, stage: "applied" }, NOW);
    const appId = String((await db.collection("applications").findOne())._id);
    await expect(decideVerification(db, FAC, String(C1), { applicationId: appId, decision: "verify", note: "Seen on portal" }, NOW)).rejects.toMatchObject({ status: 409 });
    await expect(requestVerification(db, { id: "x", collegeId: null }, oid, NOW)).rejects.toMatchObject({ code: "no_college" });

    const req = await requestVerification(db, s1, oid, NOW);
    expect(req.verification.status).toBe("requested");
    await expect(requestVerification(db, s1, oid, NOW)).rejects.toMatchObject({ status: 409 });
    expect((await verificationQueue(db, String(C1))).map((r) => r.id)).toEqual([appId]);
    expect(await verificationQueue(db, String(C2))).toEqual([]);
    await expect(decideVerification(db, "fac-2", String(C2), { applicationId: appId, decision: "verify", note: "Not my student" }, NOW)).rejects.toMatchObject({ status: 404 });

    expect(await decideVerification(db, FAC, String(C1), { applicationId: appId, decision: "verify", note: "Seen on portal" }, NOW)).toEqual({ status: "verified" });
    const stored = await db.collection("applications").findOne();
    expect(stored.verification).toMatchObject({ status: "verified", by: FAC, note: "Seen on portal", stage: "applied" });
    expect((await getApplication(db, s1.id, oid)).verified).toBe(true);
    expect(await db.collection("auditLog").countDocuments({ action: "application.verify" })).toBe(1);

    await trackApplication(db, s1, { opportunityId: oid, stage: "oa" }, NOW);
    expect((await getApplication(db, s1.id, oid)).verification.status).toBe("self_reported");
  });
});
