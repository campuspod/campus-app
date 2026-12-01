// Runs against a throwaway in-memory replica set (transactions need one). Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { DecisionError, countCollegeRequests, decideCollegeRequest } from "@/lib/server/colleges";
import { rules } from "@/lib/shared/validators";

let replSet;
let client;
let db;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("college-tests");
  await db.collection("colleges").createIndex(
    { domains: 1 },
    { unique: true, partialFilterExpression: { status: "approved" } },
  );
  await db.collection("collegeRequests").createIndex(
    { domain: 1 },
    { unique: true, partialFilterExpression: { status: "pending" } },
  );
  await db.createCollection("auditLog");
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of ["colleges", "collegeRequests", "auditLog"]) await db.collection(c).deleteMany({});
});

async function request(domain = "test-college.invalid", name = "Test College") {
  const { insertedId } = await db.collection("collegeRequests").insertOne({
    name,
    website: `https://www.${domain}`,
    domain,
    status: "pending",
    submittedAt: new Date(),
  });
  return String(insertedId);
}

async function decide(requestId, decision, extra = {}) {
  return decideCollegeRequest(client, db, { requestId, decision, actorId: "admin-1", ...extra });
}

async function failure(promise) {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("expected a DecisionError");
}

describe("college decisions", () => {
  it("approves: creates one college, marks the request, writes an audit entry", async () => {
    const id = await request();
    const out = await decide(id, "approve", { name: "  Test   College of Tests " });
    expect(out.status).toBe("approved");
    const colleges = await db.collection("colleges").find().toArray();
    expect(colleges).toHaveLength(1);
    expect(colleges[0]).toMatchObject({ name: "Test College of Tests", domains: ["test-college.invalid"], status: "approved", approvedBy: "admin-1" });
    const req = await db.collection("collegeRequests").findOne();
    expect(req).toMatchObject({ status: "approved", decidedBy: "admin-1" });
    expect(String(req.collegeId)).toBe(out.collegeId);
    const audit = await db.collection("auditLog").find().toArray();
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ action: "college.approve", actorId: "admin-1", details: { domain: "test-college.invalid" } });
  });

  it("rejects: no college, reason recorded, audit entry written", async () => {
    const id = await request();
    await decide(id, "reject", { reason: "Not a college" });
    expect(await db.collection("colleges").countDocuments()).toBe(0);
    expect(await db.collection("collegeRequests").findOne()).toMatchObject({ status: "rejected", reason: "Not a college" });
    expect(await db.collection("auditLog").findOne()).toMatchObject({ action: "college.reject", details: { reason: "Not a college" } });
  });

  it("refuses a second decision with 409 and leaves no extra writes", async () => {
    const id = await request();
    await decide(id, "reject");
    const err = await failure(decide(id, "approve"));
    expect(err).toBeInstanceOf(DecisionError);
    expect(err.status).toBe(409);
    expect(await db.collection("colleges").countDocuments()).toBe(0);
    expect(await db.collection("auditLog").countDocuments()).toBe(1);
  });

  it("returns 404 for unknown or malformed ids", async () => {
    expect((await failure(decide("not-an-id", "approve"))).status).toBe(404);
    expect((await failure(decide("0123456789abcdef01234567", "approve"))).status).toBe(404);
  });

  it("lets only one of many concurrent approvals of the same request win", async () => {
    const id = await request();
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => decide(id, "approve")));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results.filter((x) => x.status === "rejected")) expect(r.reason.status).toBe(409);
    expect(await db.collection("colleges").countDocuments()).toBe(1);
    expect(await db.collection("auditLog").countDocuments()).toBe(1);
  });

  it("never approves a domain that already belongs to an approved college", async () => {
    await decide(await request("shared.invalid", "First"), "approve");
    // A new request for the same domain can be filed once the first is no longer pending…
    const again = await request("shared.invalid", "Second");
    const err = await failure(decide(again, "approve"));
    // …but approving it is refused, and the request stays pending with nothing half-written.
    expect(err.status).toBe(409);
    expect(err.code).toBe("domain_taken");
    expect(await db.collection("colleges").countDocuments({ domains: "shared.invalid" })).toBe(1);
    expect((await db.collection("collegeRequests").findOne({ name: "Second" })).status).toBe("pending");
    expect(await db.collection("auditLog").countDocuments()).toBe(1);
  });

  it("refuses personal email providers as college domains", async () => {
    expect(rules.domain("gmail.com")).toBeTruthy();
    expect(rules.domain("@Outlook.com")).toBeTruthy();
    const id = await request("gmail.com", "Not A College");
    const err = await failure(decide(id, "approve"));
    expect(err.status).toBe(422);
    expect(await db.collection("colleges").countDocuments()).toBe(0);
    expect(await db.collection("auditLog").countDocuments()).toBe(0);
  });

  it("counts requests by status", async () => {
    const a = await request("a.invalid");
    await request("b.invalid");
    await decide(a, "reject");
    expect(await countCollegeRequests(db)).toEqual({ pending: 1, approved: 0, rejected: 1 });
  });
});
