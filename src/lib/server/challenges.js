import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const VERIFIED_TTL_MS = 30 * 60 * 1000;
export const RESEND_AFTER_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;

function hashCode(email, purpose, code) {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET)
    .update(`${purpose}:${email}:${code}`)
    .digest("hex");
}

/**
 * Create (or replace) a challenge. Throttles resends per email+purpose.
 * @returns {Promise<{ok:true, code:string} | {ok:false, reason:"throttled", retryAfter:number}>}
 */
export async function createChallenge(db, { email, purpose, collegeId = null }) {
  const col = db.collection("emailChallenges");
  const now = new Date();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  try {
    await col.updateOne(
      { email, purpose, lastSentAt: { $lte: new Date(now.getTime() - RESEND_AFTER_MS) } },
      {
        $set: {
          codeHash: hashCode(email, purpose, code),
          attempts: 0,
          verifiedAt: null,
          collegeId,
          lastSentAt: now,
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
        },
      },
      { upsert: true },
    );
    return { ok: true, code };
  } catch (err) {
    if (err?.code === 11000) {
      const existing = await col.findOne({ email, purpose }, { projection: { lastSentAt: 1 } });
      const wait = existing ? RESEND_AFTER_MS - (now - existing.lastSentAt) : RESEND_AFTER_MS;
      return { ok: false, reason: "throttled", retryAfter: Math.max(1, Math.ceil(wait / 1000)) };
    }
    throw err;
  }
}

/** Remove a challenge (e.g. when the email could not be sent). */
export function dropChallenge(db, { email, purpose }) {
  return db.collection("emailChallenges").deleteOne({ email, purpose, verifiedAt: null });
}

/**
 * Check a code. Each check consumes an attempt atomically.
 * @returns {Promise<{ok:true, collegeId:string|null} | {ok:false, reason:"invalid"|"expired"}>}
 */
export async function verifyChallenge(db, { email, purpose, code }) {
  const col = db.collection("emailChallenges");
  const now = new Date();
  const doc = await col.findOneAndUpdate(
    { email, purpose, verifiedAt: null, expiresAt: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  );
  if (!doc) return { ok: false, reason: "expired" };
  const expected = Buffer.from(doc.codeHash, "hex");
  const actual = Buffer.from(hashCode(email, purpose, code), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false, reason: doc.attempts >= MAX_ATTEMPTS ? "expired" : "invalid" };
  }
  await col.updateOne(
    { _id: doc._id },
    { $set: { verifiedAt: now, expiresAt: new Date(now.getTime() + VERIFIED_TTL_MS) } },
  );
  return { ok: true, collegeId: doc.collegeId ?? null };
}

/** Atomically take a verified challenge so it can be used exactly once. */
export function consumeVerified(db, { email, purpose }) {
  return db.collection("emailChallenges").findOneAndDelete({
    email,
    purpose,
    verifiedAt: { $ne: null },
    expiresAt: { $gt: new Date() },
  });
}
