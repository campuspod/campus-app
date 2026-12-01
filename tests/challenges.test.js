// Runs against a throwaway in-memory MongoDB that exists only for this test run.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import {
  MAX_ATTEMPTS,
  consumeVerified,
  createChallenge,
  verifyChallenge,
} from "@/lib/server/challenges";
import { rateLimit } from "@/lib/server/rate-limit";

let server;
let client;
let db;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET = "test-only-secret-not-used-anywhere-else";
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("challenge-tests");
  await db.collection("emailChallenges").createIndex({ email: 1, purpose: 1 }, { unique: true });
  await db.collection("rateLimits").createIndex({ key: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  vi.useRealTimers();
  await db.collection("emailChallenges").deleteMany({});
  await db.collection("rateLimits").deleteMany({});
});

const email = "student@test.invalid";

function wrong(code) {
  return code === "000000" ? "111111" : "000000";
}

describe("email challenges", () => {
  it("verifies the right code and keeps the college from the server record", async () => {
    const c = await createChallenge(db, { email, purpose: "register", collegeId: "college-1" });
    expect(c.ok).toBe(true);
    expect(c.code).toMatch(/^\d{6}$/);
    const stored = await db.collection("emailChallenges").findOne({ email });
    expect(stored.codeHash).not.toContain(c.code); // stored hashed, never plain
    const v = await verifyChallenge(db, { email, purpose: "register", code: c.code });
    expect(v).toEqual({ ok: true, collegeId: "college-1" });
  });

  it("rejects wrong codes and locks after the attempt cap", async () => {
    const c = await createChallenge(db, { email, purpose: "register" });
    for (let i = 0; i < MAX_ATTEMPTS - 1; i += 1) {
      expect((await verifyChallenge(db, { email, purpose: "register", code: wrong(c.code) })).reason).toBe("invalid");
    }
    expect((await verifyChallenge(db, { email, purpose: "register", code: wrong(c.code) })).reason).toBe("expired");
    // Even the right code fails once the cap is reached.
    expect((await verifyChallenge(db, { email, purpose: "register", code: c.code })).ok).toBe(false);
  });

  it("rejects an expired code", async () => {
    const c = await createChallenge(db, { email, purpose: "register" });
    await db.collection("emailChallenges").updateOne({ email }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await verifyChallenge(db, { email, purpose: "register", code: c.code })).toEqual({ ok: false, reason: "expired" });
  });

  it("throttles resends within 60 seconds", async () => {
    expect((await createChallenge(db, { email, purpose: "register" })).ok).toBe(true);
    const again = await createChallenge(db, { email, purpose: "register" });
    expect(again.ok).toBe(false);
    expect(again.reason).toBe("throttled");
    expect(again.retryAfter).toBeGreaterThan(0);
  });

  it("allows a resend after the throttle window and invalidates the old code", async () => {
    const first = await createChallenge(db, { email, purpose: "register" });
    await db.collection("emailChallenges").updateOne({ email }, { $set: { lastSentAt: new Date(Date.now() - 61_000) } });
    const second = await createChallenge(db, { email, purpose: "register" });
    expect(second.ok).toBe(true);
    if (first.code !== second.code) {
      expect((await verifyChallenge(db, { email, purpose: "register", code: first.code })).ok).toBe(false);
    }
  });

  it("keeps register and reset challenges separate", async () => {
    const reg = await createChallenge(db, { email, purpose: "register" });
    expect((await verifyChallenge(db, { email, purpose: "reset", code: reg.code })).ok).toBe(false);
  });

  it("cannot consume an unverified challenge", async () => {
    await createChallenge(db, { email, purpose: "register" });
    expect(await consumeVerified(db, { email, purpose: "register" })).toBeNull();
  });

  it("lets exactly one of many concurrent completes consume a verified challenge", async () => {
    const c = await createChallenge(db, { email, purpose: "register", collegeId: "college-1" });
    await verifyChallenge(db, { email, purpose: "register", code: c.code });
    const results = await Promise.all(Array.from({ length: 8 }, () => consumeVerified(db, { email, purpose: "register" })));
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe("rate limit", () => {
  it("limits after max hits in a window", async () => {
    const outcomes = [];
    for (let i = 0; i < 4; i += 1) outcomes.push(await rateLimit(db, "t:ip", { max: 3, windowSec: 60 }));
    expect(outcomes.map((o) => o.limited)).toEqual([false, false, false, true]);
    expect(outcomes[3].retryAfter).toBeGreaterThan(0);
  });
});

describe("ensureIndexes", () => {
  it("tolerates an equivalent index created under another name (Better Auth's user_email_uidx)", async () => {
    const { ensureIndexes } = await import("@/lib/server/indexes");
    const fresh = client.db("index-conflict-tests");
    await fresh.collection("user").createIndex({ email: 1 }, { unique: true, name: "user_email_uidx" });
    globalThis.__campuslabIndexes = null;
    await expect(ensureIndexes(fresh)).resolves.toBeDefined();
    globalThis.__campuslabIndexes = null;
    await fresh.dropDatabase();
  });
});
