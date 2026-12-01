import "server-only";
import { ObjectId } from "mongodb";
import { CmsError, withTransaction } from "./cms";

/** Announcements and sponsored placements share one lifecycle. */
export const ITEM_KINDS = {
  announcements: {
    collection: "announcements",
    audit: "announcement",
    fields: ["title", "body", "link", "audience", "startsAt", "endsAt"],
    activeLimit: 5,
  },
  placements: {
    collection: "placements",
    audit: "placement",
    fields: ["sponsor", "kind", "title", "link", "theme", "art", "audience", "startsAt", "endsAt"],
    activeLimit: 3,
  },
  // F20: students read these through src/lib/server/opportunities.js, not activeItemsFor.
  opportunities: {
    collection: "opportunities",
    audit: "opportunity",
    fields: ["title", "organization", "type", "workMode", "location", "compensation", "eligibility", "description", "applyLink", "sourceLink", "minCgpa", "batches", "branches", "maxBacklogs", "audience", "startsAt", "endsAt"],
    activeLimit: 100,
  },
  // F27: students read these through src/lib/server/interviews.js.
  interviewQuestions: {
    collection: "interviewQuestions",
    audit: "interview_question",
    fields: ["title", "round", "skill", "keyPoints", "followUp", "modelAnswer", "audience", "startsAt", "endsAt"],
    activeLimit: 500,
  },
};

export const ITEM_STATUSES = ["draft", "published", "archived"];

const TRANSITIONS = {
  publish: { from: ["draft"], to: "published" },
  unpublish: { from: ["published"], to: "draft" },
  archive: { from: ["draft", "published"], to: "archived" },
};

function spec(kind) {
  const s = ITEM_KINDS[kind];
  if (!s) throw new CmsError(404, "not_found", "Unknown content type.");
  return s;
}

function toId(id) {
  if (!ObjectId.isValid(id)) throw new CmsError(404, "not_found", "This item doesn't exist.");
  return new ObjectId(id);
}

/** Serialisable admin/client view. */
export function itemView(doc) {
  const out = { id: String(doc._id), status: doc.status, version: doc.version };
  for (const [k, v] of Object.entries(doc)) {
    if (k === "_id" || k === "createdBy" || k === "updatedBy") continue;
    out[k] = v instanceof Date ? v.toISOString() : v instanceof ObjectId ? String(v) : v;
  }
  return out;
}

/** The audience must be "all" or an approved college. */
async function checkAudience(db, audience, session) {
  if (audience === "all") return;
  if (!ObjectId.isValid(audience)) throw new CmsError(400, "validation_failed", "Choose a valid audience.");
  const college = await db
    .collection("colleges")
    .findOne({ _id: new ObjectId(audience), status: "approved" }, { session, projection: { _id: 1 } });
  if (!college) throw new CmsError(400, "validation_failed", "That college isn't approved.");
}

function pick(kind, values) {
  const out = {};
  for (const f of spec(kind).fields) out[f] = values[f] ?? null;
  return out;
}

export async function listItems(db, kind, status) {
  const docs = await db
    .collection(spec(kind).collection)
    .find({ status })
    .sort(status === "published" ? { startsAt: -1 } : { updatedAt: -1 })
    .limit(200)
    .toArray();
  return docs.map(itemView);
}

export async function countItems(db, kind) {
  const rows = await db
    .collection(spec(kind).collection)
    .aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }])
    .toArray();
  const counts = { draft: 0, published: 0, archived: 0 };
  for (const r of rows) if (r._id in counts) counts[r._id] = r.n;
  return counts;
}

export async function createItem(db, kind, { values, actorId }) {
  await checkAudience(db, values.audience);
  const now = new Date();
  const doc = { ...pick(kind, values), status: "draft", version: 1, createdBy: actorId, createdAt: now, updatedBy: actorId, updatedAt: now };
  const { insertedId } = await db.collection(spec(kind).collection).insertOne(doc);
  return itemView({ _id: insertedId, ...doc });
}

/** Only drafts are editable; the version must match. */
export async function updateDraft(db, kind, { id, version, values, actorId }) {
  const _id = toId(id);
  await checkAudience(db, values.audience);
  const col = db.collection(spec(kind).collection);
  const doc = await col.findOneAndUpdate(
    { _id, version, status: "draft" },
    { $set: { ...pick(kind, values), updatedBy: actorId, updatedAt: new Date() }, $inc: { version: 1 } },
    { returnDocument: "after" },
  );
  if (!doc) throw await explainMiss(col, _id, version);
  return itemView(doc);
}

async function explainMiss(col, _id, version, session) {
  const current = await col.findOne({ _id }, { session, projection: { status: 1, version: 1 } });
  if (!current) return new CmsError(404, "not_found", "This item doesn't exist.");
  if (current.version !== version) {
    return new CmsError(409, "stale", "Someone else changed this since you opened it. Reload to see the latest version.");
  }
  return new CmsError(409, "wrong_status", `This item is ${current.status}; unpublish it to edit.`);
}

/** publish / unpublish / archive, with an audit entry, in one transaction. */
export async function transitionItem(client, db, kind, { id, version, action, actorId }) {
  const rule = TRANSITIONS[action];
  if (!rule) throw new CmsError(400, "validation_failed", "Unknown action.");
  const _id = toId(id);
  const s = spec(kind);
  const col = db.collection(s.collection);
  return withTransaction(client, async (session) => {
    const now = new Date();
    const current = await col.findOne({ _id }, { session });
    if (!current) throw new CmsError(404, "not_found", "This item doesn't exist.");
    if (current.version !== version) {
      throw new CmsError(409, "stale", "Someone else changed this since you opened it. Reload to see the latest version.");
    }
    if (!rule.from.includes(current.status)) {
      throw new CmsError(409, "wrong_status", `This item is already ${current.status}.`);
    }
    if (action === "publish") {
      await checkAudience(db, current.audience, session);
      if (current.endsAt && current.endsAt <= now) {
        throw new CmsError(422, "already_ended", "The end date has passed. Edit the dates before publishing.");
      }
    }
    const set = { status: rule.to, updatedBy: actorId, updatedAt: now, ...(action === "publish" ? { publishedAt: now, publishedBy: actorId } : {}) };
    const doc = await col.findOneAndUpdate(
      { _id, version, status: current.status },
      { $set: set, $inc: { version: 1 } },
      { session, returnDocument: "after" },
    );
    if (!doc) throw new CmsError(409, "stale", "Someone else changed this since you opened it. Reload to see the latest version.");
    await db.collection("auditLog").insertOne(
      { at: now, actorId, action: `${s.audit}.${action}`, target: { type: s.audit, id: _id }, details: { title: current.title } },
      { session },
    );
    return itemView(doc);
  });
}

/**
 * What a signed-in student should see now: published, inside the date window,
 * for everyone or their college. Admin-only fields are dropped.
 */
export async function activeItemsFor(db, kind, user, now = new Date()) {
  const s = spec(kind);
  const audiences = ["all", ...(user?.collegeId ? [String(user.collegeId)] : [])];
  const docs = await db
    .collection(s.collection)
    .find({
      status: "published",
      audience: { $in: audiences },
      startsAt: { $lte: now },
      $or: [{ endsAt: null }, { endsAt: { $gt: now } }],
    })
    .sort({ startsAt: -1 })
    .limit(s.activeLimit)
    .toArray();
  return docs.map((d) => {
    const v = itemView(d);
    delete v.sponsor;
    delete v.version;
    delete v.status;
    delete v.publishedBy;
    return v;
  });
}
