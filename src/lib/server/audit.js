import "server-only";
import { ObjectId } from "mongodb";

/** F21: read-only access to `auditLog` for the admin viewer. Nothing here writes. */

export const AUDIT_PAGE = 50;
const MAX_KEYS = 8;
const MAX_VALUE = 120;
const CURSOR_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z)_([a-f0-9]{24})$/;

/** "<atISO>_<id>" → {at, id} or null. */
export function parseCursor(value) {
  const m = typeof value === "string" ? CURSOR_RE.exec(value) : null;
  if (!m) return null;
  const at = new Date(m[1]);
  return Number.isNaN(at.getTime()) ? null : { at, id: new ObjectId(m[2]) };
}

const cursorOf = (doc) => `${doc.at.toISOString()}_${String(doc._id)}`;

function short(value) {
  const text = typeof value === "string" ? value : value instanceof Date ? value.toISOString() : JSON.stringify(value);
  const s = text ?? String(value);
  return s.length > MAX_VALUE ? `${s.slice(0, MAX_VALUE - 1)}…` : s;
}

/** One level of key: value pairs for display, shortened. */
export function formatDetails(details) {
  if (!details || typeof details !== "object") return [];
  return Object.entries(details)
    .slice(0, MAX_KEYS)
    .map(([key, value]) => ({ key, value: short(value instanceof ObjectId ? String(value) : value) }));
}

export async function auditActions(db) {
  const list = await db.collection("auditLog").distinct("action");
  return list.filter((a) => typeof a === "string").sort();
}

/**
 * Newest first, keyset-paged by (at, _id).
 * @returns {Promise<{rows:any[], next:string|null}>}
 */
export async function listAudit(db, { action, before } = {}, limit = AUDIT_PAGE) {
  const query = {};
  if (typeof action === "string" && action) query.action = action;
  const cursor = before ? parseCursor(before) : null;
  if (cursor) query.$or = [{ at: { $lt: cursor.at } }, { at: cursor.at, _id: { $lt: cursor.id } }];
  const docs = await db.collection("auditLog").find(query).sort({ at: -1, _id: -1 }).limit(limit + 1).toArray();
  const more = docs.length > limit;
  const page = more ? docs.slice(0, limit) : docs;

  const ids = [...new Set(page.map((d) => String(d.actorId || "")).filter((id) => ObjectId.isValid(id) && id.length === 24))];
  const users = ids.length
    ? await db.collection("user").find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1, email: 1 } }).toArray()
    : [];
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const rows = page.map((d) => {
    const actor = byId.get(String(d.actorId || ""));
    return {
      id: String(d._id),
      at: d.at.toISOString(),
      action: d.action,
      actor: actor
        ? { name: actor.name || "Member", email: actor.email || "" }
        : { name: ids.includes(String(d.actorId || "")) ? "Deleted account" : "System / CLI", email: "" },
      actorId: d.actorId ? String(d.actorId) : null,
      target: d.target ? { type: d.target.type || "", id: d.target.id ? String(d.target.id) : "" } : null,
      details: formatDetails(d.details),
    };
  });
  return { rows, next: more ? cursorOf(page[page.length - 1]) : null };
}
