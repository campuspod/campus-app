import "server-only";
import { ObjectId } from "mongodb";

export const CATEGORIES = ["team", "hackathon", "event", "social", "quiz"];
export const DEFAULT_PREFS = { team: true, hackathon: true, event: true, social: true, quiz: true, inApp: true, email: false };

export async function getPrefs(db, userId) {
  const doc = await db.collection("notificationPrefs").findOne({ _id: String(userId) });
  const out = { ...DEFAULT_PREFS };
  for (const k of Object.keys(DEFAULT_PREFS)) if (typeof doc?.[k] === "boolean") out[k] = doc[k];
  return out;
}

export async function savePrefs(db, userId, prefs, { emailAvailable = false } = {}) {
  const clean = {};
  for (const k of Object.keys(DEFAULT_PREFS)) clean[k] = Boolean(prefs[k]);
  if (!emailAvailable) clean.email = false; // can't opt in to a channel that doesn't exist
  await db.collection("notificationPrefs").updateOne({ _id: String(userId) }, { $set: { ...clean, updatedAt: new Date() } }, { upsert: true });
  return clean;
}

/**
 * Create one in-app notification. Never throws: a failed notification must not
 * undo or fail the action that triggered it. Skips self-notifications and
 * honours the recipient's preferences. `link` must be an internal path.
 */
export async function notify(db, { userId, category, type, actorId = null, subject, text, link, refId = null, dedupeKey = null }) {
  try {
    userId = String(userId);
    if (!userId || (actorId && String(actorId) === userId)) return false;
    if (typeof link !== "string" || !link.startsWith("/") || link.startsWith("//")) return false;
    const prefs = await getPrefs(db, userId);
    if (!prefs.inApp || prefs[category] === false) return false;
    const doc = {
      userId,
      category,
      type,
      actorId: actorId ? String(actorId) : null,
      subject: String(subject || "").slice(0, 120),
      text: String(text || "").slice(0, 240),
      link,
      refId: refId ? String(refId) : null,
      readAt: null,
      createdAt: new Date(),
    };
    if (dedupeKey) {
      const res = await db.collection("notifications").updateOne({ userId, dedupeKey }, { $setOnInsert: { ...doc, dedupeKey } }, { upsert: true });
      return Boolean(res.upsertedId);
    }
    await db.collection("notifications").insertOne(doc);
    return true;
  } catch (err) {
    console.error("[notify] failed:", err?.name || "Error", err?.code ?? "");
    return false;
  }
}

export async function notifyMany(db, userIds, payload) {
  const unique = [...new Set(userIds.map(String))];
  await Promise.all(unique.map((userId) => notify(db, { ...payload, userId })));
}

/** Display name for notification text (profile name first). */
export async function displayName(db, userId) {
  try {
    const p = await db.collection("profiles").findOne({ _id: String(userId) }, { projection: { name: 1 } });
    if (p?.name) return p.name;
    if (!ObjectId.isValid(String(userId))) return "Someone";
    const u = await db.collection("user").findOne({ _id: new ObjectId(String(userId)) }, { projection: { name: 1 } });
    return u?.name || "Someone";
  } catch {
    return "Someone";
  }
}

export async function listNotifications(db, userId, { unreadOnly = false, limit = 50 } = {}) {
  const filter = { userId: String(userId), ...(unreadOnly ? { readAt: null } : {}) };
  const docs = await db.collection("notifications").find(filter).sort({ createdAt: -1 }).limit(limit).toArray();
  const actorIds = [...new Set(docs.map((d) => d.actorId).filter((a) => a && ObjectId.isValid(a)))];
  const actors = await db.collection("user").find({ _id: { $in: actorIds.map((a) => new ObjectId(a)) } }, { projection: { name: 1, image: 1 } }).toArray();
  const byId = new Map(actors.map((a) => [String(a._id), { name: a.name || "Member", image: a.image || null }]));
  return docs.map((d) => ({
    id: String(d._id),
    category: d.category,
    type: d.type,
    subject: d.subject,
    text: d.text,
    link: d.link,
    refId: d.refId,
    actor: d.actorId ? { id: d.actorId, ...(byId.get(d.actorId) || { name: d.subject, image: null }) } : null,
    read: Boolean(d.readAt),
    createdAt: d.createdAt.toISOString(),
  }));
}

export async function unreadCount(db, userId) {
  return db.collection("notifications").countDocuments({ userId: String(userId), readAt: null });
}

/** Mark one notification read and return its link — only if it belongs to this user. */
export async function markRead(db, userId, id) {
  if (!ObjectId.isValid(id)) return null;
  const doc = await db
    .collection("notifications")
    .findOneAndUpdate({ _id: new ObjectId(id), userId: String(userId) }, { $set: { readAt: new Date() } }, { projection: { link: 1, readAt: 1 } });
  return doc ? doc.link : null;
}

export async function markAllRead(db, userId) {
  const res = await db.collection("notifications").updateMany({ userId: String(userId), readAt: null }, { $set: { readAt: new Date() } });
  return res.modifiedCount;
}
