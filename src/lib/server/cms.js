import "server-only";
import { CMS_SECTIONS, defaultsFor } from "@/lib/shared/cms-fields";

/** Typed failure mapped to an HTTP status by routes. */
export class CmsError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const STALE = () =>
  new CmsError(409, "stale", "Someone else changed this since you opened it. Reload to see their version, then reapply your edit.");

/** Run fn inside a transaction; always ends the session. */
export async function withTransaction(client, fn) {
  const session = client.startSession();
  try {
    let result;
    await session.withTransaction(
      async () => {
        result = await fn(session);
      },
      { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } },
    );
    return result;
  } catch (err) {
    if (err?.code === 112 || err?.hasErrorLabel?.("TransientTransactionError")) throw STALE();
    throw err;
  } finally {
    await session.endSession();
  }
}

/**
 * Admin view of one content section: draft (or published, or defaults), the
 * published values, and the version to send back on save.
 */
export async function readSection(db, key) {
  const doc = await db.collection("settings").findOne({ _id: key });
  const defaults = defaultsFor(key);
  const published = { ...defaults, ...(doc?.published || {}) };
  const draft = doc?.draft ? { ...defaults, ...doc.draft } : published;
  return {
    key,
    version: doc?.version ?? 0,
    draft,
    published,
    hasDraft: Boolean(doc?.draft),
    isPublished: Boolean(doc?.published),
    updatedAt: doc?.updatedAt?.toISOString() ?? null,
    publishedAt: doc?.publishedAt?.toISOString() ?? null,
  };
}

/** Keep only known fields, trimmed. Validation happens in the zod schema. */
function pick(key, values) {
  return Object.fromEntries(CMS_SECTIONS[key].fields.map((f) => [f.name, String(values[f.name] ?? "").trim()]));
}

/** Conditional on version; version 0 means "no document yet". */
async function bumpSettings(db, key, version, update, session) {
  const settings = db.collection("settings");
  if (version === 0) {
    try {
      await settings.insertOne({ _id: key, version: 1, ...update.$set }, { session });
      return;
    } catch (err) {
      if (err?.code === 11000) throw STALE();
      throw err;
    }
  }
  const res = await settings.updateOne({ _id: key, version }, { ...update, $inc: { version: 1 } }, { session });
  if (res.matchedCount !== 1) throw STALE();
}

export async function saveDraft(db, { key, version, values, actorId }) {
  await bumpSettings(db, key, version, { $set: { draft: pick(key, values), updatedAt: new Date(), updatedBy: actorId } });
  return readSection(db, key);
}

export async function discardDraft(db, { key, version, actorId }) {
  if (version === 0) return readSection(db, key);
  await bumpSettings(db, key, version, { $unset: { draft: "" }, $set: { updatedAt: new Date(), updatedBy: actorId } });
  return readSection(db, key);
}

/** Copy the draft (or the posted values) to published, with an audit entry, atomically. */
export async function publishSection(client, db, { key, version, values, actorId }) {
  const content = pick(key, values);
  await withTransaction(client, async (session) => {
    const now = new Date();
    await bumpSettings(
      db,
      key,
      version,
      { $set: { published: content, publishedAt: now, publishedBy: actorId, updatedAt: now, updatedBy: actorId }, ...(version ? { $unset: { draft: "" } } : {}) },
      session,
    );
    await db.collection("auditLog").insertOne(
      { at: now, actorId, action: "content.publish", target: { type: "settings", id: key }, details: { fields: Object.keys(content) } },
      { session },
    );
  });
  return readSection(db, key);
}
