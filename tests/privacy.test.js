// F29 "Your data". Server flows on a throwaway in-memory replica set. Test-only fixtures.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { cancelAccountDeletion, deleteLearningData, deletionStatus, exportData, isFresh, LEARNING_COLLECTIONS, pendingDeletionRequests, requestAccountDeletion } from "@/lib/server/privacy";
import { privacyActionSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const U1 = new ObjectId();
const U2 = new ObjectId();
const COLS = ["user", "account", "session", "profiles", "posts", "quizAttempts", "dsaSubmissions", "deletionRequests", ...LEARNING_COLLECTIONS];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("privacy-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("deletionRequests").createIndex({ userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
  await db.collection("user").insertMany([
    { _id: U1, name: "Test One", email: "one@example.test", createdAt: new Date("2026-01-01T00:00:00Z") },
    { _id: U2, name: "Test Two", email: "two@example.test" },
  ]);
  await db.collection("account").insertOne({ userId: String(U1), password: "HASH-SECRET" });
  await db.collection("session").insertOne({ userId: String(U1), token: "TOKEN-SECRET" });
  await db.collection("profiles").insertOne({ _id: String(U1), headline: "Test headline" });
  await db.collection("posts").insertMany([
    { authorId: String(U1), text: "mine" },
    { authorId: String(U2), text: "OTHER-USER-POST" },
  ]);
  await db.collection("quizAttempts").insertOne({ userId: String(U1), quizId: new ObjectId(), status: "submitted", submittedAt: new Date() });
  for (const c of LEARNING_COLLECTIONS) await db.collection(c).insertMany([{ userId: String(U1), x: 1 }, { userId: String(U2), x: 2 }]);
});

describe("export", () => {
  it("contains only this user's records and no auth secrets", async () => {
    const out = await exportData(db, String(U1));
    const text = JSON.stringify(out);
    expect(out.account).toMatchObject({ name: "Test One", email: "one@example.test" });
    expect(out.profile.headline).toBe("Test headline");
    expect(out.data.posts.map((p) => p.text)).toEqual(["mine"]);
    expect(out.data.quizAttempts).toHaveLength(1);
    expect(out.data.applications).toHaveLength(1);
    expect(text).not.toMatch(/HASH-SECRET|TOKEN-SECRET|OTHER-USER-POST|two@example/);
    expect(typeof out.data.quizAttempts[0].quizId).toBe("string");
  });
});

describe("deletion", () => {
  it("learning-data deletion removes only this user's MVP-kit records and keeps quiz/DSA", async () => {
    const counts = await deleteLearningData(db, String(U1));
    expect(Object.values(counts).every((n) => n === 1)).toBe(true);
    for (const c of LEARNING_COLLECTIONS) {
      expect(await db.collection(c).countDocuments({ userId: String(U1) })).toBe(0);
      expect(await db.collection(c).countDocuments({ userId: String(U2) })).toBe(1);
    }
    expect(await db.collection("quizAttempts").countDocuments({ userId: String(U1) })).toBe(1);
  });

  it("one pending account-deletion request; cancel works; admins see it", async () => {
    expect((await deletionStatus(db, String(U1))).pending).toBe(false);
    await requestAccountDeletion(db, String(U1));
    await requestAccountDeletion(db, String(U1));
    expect(await db.collection("deletionRequests").countDocuments({ status: "pending" })).toBe(1);
    expect((await pendingDeletionRequests(db))[0]).toMatchObject({ email: "one@example.test" });
    expect((await cancelAccountDeletion(db, String(U1))).pending).toBe(false);
    expect(await pendingDeletionRequests(db)).toEqual([]);
  });
});

describe("guards", () => {
  it("fresh session within 15 minutes; DELETE literal required", () => {
    const now = new Date("2026-11-10T06:00:00Z");
    expect(isFresh({ createdAt: new Date(now.getTime() - 14 * 60_000) }, now)).toBe(true);
    expect(isFresh({ createdAt: new Date(now.getTime() - 16 * 60_000) }, now)).toBe(false);
    expect(isFresh(null, now)).toBe(false);
    expect(privacyActionSchema.safeParse({ action: "delete_learning", confirm: "delete" }).success).toBe(false);
    expect(privacyActionSchema.safeParse({ action: "delete_learning", confirm: "DELETE" }).success).toBe(true);
  });
});
