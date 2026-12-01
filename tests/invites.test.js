// F30 one-time invites on a throwaway in-memory replica set. Test-only fixtures (example.test addresses).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { claimInvite, finishInvite, hashToken, peekInvite, releaseInvite } from "@/lib/server/invites";
import { inviteSetupSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const TOKEN = "a".repeat(43);
const NOW = new Date("2026-12-01T06:00:00Z");

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("invite-tests");
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  await db.collection("userInvites").deleteMany({});
  await db.collection("user").deleteMany({});
  await db.collection("userInvites").insertOne({ _id: hashToken(TOKEN), email: "founder@example.test", name: "Test Founder", role: "student", createdAt: NOW, expiresAt: new Date(NOW.getTime() + 3600_000), usedAt: null });
});

describe("invites", () => {
  it("peeks only valid invites and never stores the raw token", async () => {
    expect(await peekInvite(db, TOKEN, NOW)).toEqual({ email: "founder@example.test", name: "Test Founder" });
    await expect(peekInvite(db, "b".repeat(43), NOW)).rejects.toMatchObject({ status: 410 });
    await expect(peekInvite(db, TOKEN, new Date(NOW.getTime() + 7200_000))).rejects.toMatchObject({ status: 410 });
    expect(JSON.stringify(await db.collection("userInvites").findOne())).not.toContain(TOKEN);
  });

  it("claims once; release allows a retry; finish sets student + verified", async () => {
    const inv = await claimInvite(db, TOKEN, NOW);
    await expect(claimInvite(db, TOKEN, NOW)).rejects.toMatchObject({ status: 410 });
    await releaseInvite(db, TOKEN);
    await claimInvite(db, TOKEN, NOW);
    await db.collection("user").insertOne({ email: "founder@example.test", name: "Test Founder" });
    await finishInvite(db, inv);
    expect(await db.collection("user").findOne()).toMatchObject({ emailVerified: true, roles: ["student"] });
  });

  it("refuses when the email already has an account", async () => {
    await db.collection("user").insertOne({ email: "founder@example.test" });
    await expect(claimInvite(db, TOKEN, NOW)).rejects.toMatchObject({ status: 409, code: "account_exists" });
  });

  it("schema rejects bad tokens and weak passwords", () => {
    expect(inviteSetupSchema.safeParse({ action: "peek", token: "short" }).success).toBe(false);
    expect(inviteSetupSchema.safeParse({ action: "complete", token: TOKEN, password: "123" }).success).toBe(false);
    expect(inviteSetupSchema.safeParse({ action: "complete", token: TOKEN, password: "a-long-enough-Passw0rd" }).success).toBe(true);
  });
});
