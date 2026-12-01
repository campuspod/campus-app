// F20 opportunities. Runs against a throwaway in-memory replica set. Test-only data:
// the organisation names and links below are placeholders, not real postings.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { createItem, transitionItem } from "@/lib/server/content-items";
import { getOpportunity, openOpportunities } from "@/lib/server/opportunities";
import { itemActionSchema, itemCreateSchema } from "@/lib/server/schemas";
import { rules } from "@/lib/shared/validators";
import { daysLeft } from "@/lib/shared/opportunity-options";

let replSet;
let client;
let db;
const ADMIN = "admin-test";
const DAY = 86_400_000;
const COLS = ["opportunities", "colleges", "auditLog"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("opportunity-tests");
  for (const c of COLS) await db.createCollection(c);
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

function input(over = {}) {
  const now = Date.now();
  return {
    title: "Test Posting",
    organization: "Test Org",
    type: "internship",
    workMode: "remote",
    location: "Remote",
    compensation: "",
    eligibility: "",
    description: "A test-only description long enough to pass.",
    applyLink: "https://apply.example.test/role",
    sourceLink: "https://careers.example.test/role",
    audience: "all",
    startsAt: new Date(now - DAY).toISOString(),
    endsAt: new Date(now + 10 * DAY).toISOString(),
    ...over,
  };
}

const parse = (values) => itemCreateSchema("opportunities").safeParse({ values });

async function published(over = {}) {
  const parsed = parse(input(over));
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues));
  const item = await createItem(db, "opportunities", { values: parsed.data.values, actorId: ADMIN });
  return transitionItem(client, db, "opportunities", { id: item.id, version: item.version, action: "publish", actorId: ADMIN });
}

describe("schema", () => {
  it("accepts a complete posting and nulls empty optional text", () => {
    const r = parse(input());
    expect(r.success).toBe(true);
    expect(r.data.values.compensation).toBeNull();
    expect(r.data.values.eligibility).toBeNull();
    expect(r.data.values.endsAt).toBeInstanceOf(Date);
  });

  it("requires absolute https apply and source links", () => {
    for (const bad of ["", "/opportunities", "http://example.test", "javascript:alert(1)", "https://user:pw@example.test"]) {
      expect(parse(input({ applyLink: bad })).success).toBe(false);
      expect(parse(input({ sourceLink: bad })).success).toBe(false);
    }
    expect(rules.externalLink("https://careers.example.test/x")).toBeNull();
  });

  it("enforces type, mode, required fields and the date order", () => {
    expect(parse(input({ type: "gig" })).success).toBe(false);
    expect(parse(input({ workMode: "space" })).success).toBe(false);
    expect(parse(input({ description: "too short" })).success).toBe(false);
    expect(parse(input({ endsAt: undefined })).success).toBe(false);
    const now = Date.now();
    expect(parse(input({ startsAt: new Date(now).toISOString(), endsAt: new Date(now - DAY).toISOString() })).success).toBe(false);
    expect(parse({ ...input(), createdBy: "x" }).success).toBe(false);
  });

  it("allows only the shared lifecycle actions", () => {
    const s = itemActionSchema("opportunities");
    expect(s.safeParse({ action: "publish", version: 1 }).success).toBe(true);
    expect(s.safeParse({ action: "delete", version: 1 }).success).toBe(false);
  });
});

describe("lifecycle", () => {
  it("publishes with an audit entry and refuses postings past their deadline", async () => {
    const doc = await published();
    expect(doc.status).toBe("published");
    expect(await db.collection("auditLog").countDocuments({ action: "opportunity.publish" })).toBe(1);

    const now = Date.now();
    const late = parse(input({ startsAt: new Date(now - 5 * DAY).toISOString(), endsAt: new Date(now - DAY).toISOString() })).data.values;
    const item = await createItem(db, "opportunities", { values: late, actorId: ADMIN });
    await expect(transitionItem(client, db, "opportunities", { id: item.id, version: item.version, action: "publish", actorId: ADMIN })).rejects.toMatchObject({ status: 422 });
  });

  it("refuses an audience that isn't an approved college", async () => {
    const values = parse(input({ audience: new ObjectId().toHexString() })).data.values;
    await expect(createItem(db, "opportunities", { values, actorId: ADMIN })).rejects.toMatchObject({ status: 400 });
  });
});

describe("student visibility", () => {
  it("lists only open, visible postings for the student's audience, soonest deadline first", async () => {
    const collegeA = new ObjectId();
    const collegeB = new ObjectId();
    await db.collection("colleges").insertMany([
      { _id: collegeA, name: "A", domains: ["a.test"], status: "approved" },
      { _id: collegeB, name: "B", domains: ["b.test"], status: "approved" },
    ]);
    const now = Date.now();
    const later = await published({ title: "Later", endsAt: new Date(now + 20 * DAY).toISOString() });
    const sooner = await published({ title: "Sooner", endsAt: new Date(now + 2 * DAY).toISOString() });
    const forA = await published({ title: "Only A", audience: String(collegeA) });
    await published({ title: "Only B", audience: String(collegeB) });
    const draftValues = parse(input({ title: "Draft" })).data.values;
    const draft = await createItem(db, "opportunities", { values: draftValues, actorId: ADMIN });
    // Scheduled: published but not visible yet.
    await published({ title: "Scheduled", startsAt: new Date(now + DAY).toISOString() });
    // Ended after publishing: still published, but past its deadline.
    const ended = await published({ title: "Ended" });
    await db.collection("opportunities").updateOne({ _id: new ObjectId(ended.id) }, { $set: { endsAt: new Date(now - 1000) } });

    const studentA = { id: "s-a", collegeId: String(collegeA) };
    const list = await openOpportunities(db, studentA);
    expect(list.map((o) => o.title)).toEqual(["Sooner", "Only A", "Later"]);
    expect(list[0]).not.toHaveProperty("createdBy");
    expect(list[0]).not.toHaveProperty("version");
    expect(list[0]).not.toHaveProperty("status");
    expect((await openOpportunities(db, { id: "s-none" })).map((o) => o.title)).toEqual(["Sooner", "Later"]);

    expect((await getOpportunity(db, studentA, forA.id)).title).toBe("Only A");
    expect(await getOpportunity(db, { id: "s-b", collegeId: String(collegeB) }, forA.id)).toBeNull();
    expect(await getOpportunity(db, studentA, draft.id)).toBeNull();
    expect(await getOpportunity(db, studentA, "not-an-id")).toBeNull();
    const closed = await getOpportunity(db, studentA, ended.id);
    expect(closed.closed).toBe(true);
    expect((await getOpportunity(db, studentA, sooner.id)).closed).toBe(false);
    expect(later.status).toBe("published");
  });

  it("filters by type, mode and escaped search text", async () => {
    await published({ title: "Backend Intern", organization: "Alpha Labs", type: "internship", workMode: "remote" });
    await published({ title: "Data Analyst", organization: "Beta (India)", type: "job", workMode: "onsite" });
    const student = { id: "s" };
    expect((await openOpportunities(db, student, { type: "job" })).map((o) => o.title)).toEqual(["Data Analyst"]);
    expect((await openOpportunities(db, student, { mode: "remote" })).map((o) => o.title)).toEqual(["Backend Intern"]);
    expect((await openOpportunities(db, student, { q: "alpha" })).map((o) => o.title)).toEqual(["Backend Intern"]);
    expect((await openOpportunities(db, student, { q: "(India)" })).map((o) => o.title)).toEqual(["Data Analyst"]);
    expect(await openOpportunities(db, student, { q: ".*" })).toEqual([]);
    expect((await openOpportunities(db, student, { type: "bogus" })).length).toBe(2);
  });

  it("counts days left", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    expect(daysLeft("2026-12-04T12:00:00Z", now)).toBe(3);
    expect(daysLeft("2026-11-30T00:00:00Z", now)).toBe(0);
  });
});
