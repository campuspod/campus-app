import "server-only";

/**
 * Fixed-window rate limit stored in MongoDB (shared across instances).
 * @returns {Promise<{limited:boolean, retryAfter:number}>}
 */
export async function rateLimit(db, key, { max, windowSec }) {
  const now = Date.now();
  const bucket = Math.floor(now / (windowSec * 1000));
  const resetAt = (bucket + 1) * windowSec * 1000;
  const doc = await db.collection("rateLimits").findOneAndUpdate(
    { key: `${key}:${bucket}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(resetAt) } },
    { upsert: true, returnDocument: "after" },
  );
  const count = doc?.count ?? 1;
  return { limited: count > max, retryAfter: Math.ceil((resetAt - now) / 1000) };
}
