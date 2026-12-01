import "server-only";
import { cache } from "react";
import { getDb } from "./db";
import { apiError } from "./http";
import { withTransaction } from "./cms";
import { DEFAULT_FLAGS, FEATURE_KEYS, featureForApi } from "@/lib/shared/features";

/** F21 feature flags, stored in settings `_id: "features"`. A missing key means ON. */

const DOC_ID = "features";

export class FeatureError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function serializeChanges(changes) {
  const out = {};
  for (const [key, c] of Object.entries(changes || {})) if (c?.at) out[key] = { at: new Date(c.at).toISOString(), by: c.by ? String(c.by) : null };
  return out;
}

/** Read directly (no cross-request cache) so a change applies on the next request. */
export async function getFeatureFlags(db) {
  const doc = await db.collection("settings").findOne({ _id: DOC_ID });
  const flags = { ...DEFAULT_FLAGS };
  for (const key of FEATURE_KEYS) if (doc?.flags && doc.flags[key] === false) flags[key] = false;
  return { flags, version: doc?.version ?? 0, updatedAt: doc?.updatedAt ? doc.updatedAt.toISOString() : null, updatedBy: doc?.updatedBy ?? null, changes: serializeChanges(doc?.changes) };
}

/** One read per request for pages and layouts. All ON when the database isn't configured. */
export const requestFlags = cache(async () => {
  const db = getDb();
  if (!db) return { ...DEFAULT_FLAGS };
  return (await getFeatureFlags(db)).flags;
});

export async function isFeatureOn(db, key) {
  return (await getFeatureFlags(db)).flags[key] !== false;
}

export const FEATURE_OFF_MESSAGE = "This section is turned off right now. Your data is kept.";

/** 503 feature_disabled when this API path belongs to a section that is off; otherwise null. */
export async function featureOffResponse(db, pathname) {
  const key = featureForApi(pathname);
  if (!key) return null;
  if (await isFeatureOn(db, key)) return null;
  return apiError(503, "feature_disabled", FEATURE_OFF_MESSAGE, { service: "feature", feature: key });
}

/** Admin: turn one section on/off. Versioned; audited in the same transaction. */
export async function setFeature(client, db, { key, enabled, version, actorId }) {
  if (!FEATURE_KEYS.includes(key)) throw new FeatureError(400, "validation_failed", "Unknown section.");
  await withTransaction(client, async (session) => {
    const col = db.collection("settings");
    const current = await col.findOne({ _id: DOC_ID }, { session });
    const currentVersion = current?.version ?? 0;
    if (currentVersion !== version) {
      throw new FeatureError(409, "stale", "Someone else changed the feature flags since you opened this page. Reload to see the latest.");
    }
    const now = new Date();
    const filter = current ? { _id: DOC_ID, version } : { _id: DOC_ID };
    const update = {
      $set: { [`flags.${key}`]: Boolean(enabled), [`changes.${key}`]: { at: now, by: actorId }, updatedAt: now, updatedBy: actorId },
      $inc: { version: 1 },
    };
    try {
      const res = await col.updateOne(filter, update, { session, upsert: !current });
      if (current && res.modifiedCount !== 1) throw new FeatureError(409, "stale", "Someone else changed the feature flags since you opened this page. Reload to see the latest.");
    } catch (err) {
      if (err?.code === 11000) throw new FeatureError(409, "stale", "Someone else changed the feature flags since you opened this page. Reload to see the latest.");
      throw err;
    }
    await db.collection("auditLog").insertOne(
      { at: now, actorId, action: enabled ? "feature.enable" : "feature.disable", target: { type: "feature", id: key }, details: { key } },
      { session },
    );
  });
  // Read after the commit so the caller sees the new state.
  return getFeatureFlags(db);
}
