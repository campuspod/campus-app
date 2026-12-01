import "server-only";
import { ObjectId } from "mongodb";
import { pairKey } from "./connections";
import { displayName, notify } from "./notifications";

/**
 * F16 Messages. Access is decided from current state on every call:
 * direct = live connection or an accepted message request; team = current
 * `teams.memberIds`. Thread keys are derived, so there's no thread document to duplicate.
 */

export const HISTORY_LIMIT = 100;
export const TEXT_MAX = 2000;

export class MessageError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const unavailable = () => new MessageError(404, "not_found", "This conversation isn't available.");
const isId = (v) => typeof v === "string" && /^[a-f0-9]{24}$/.test(v);

export const threadKey = (kind, me, id) => (kind === "team" ? `team:${id}` : `direct:${pairKey(me, id)}`);

/** Display names + images for user ids (profile name first, as notifications do). */
async function people(db, ids) {
  const list = [...new Set(ids.map(String))].filter(isId);
  if (!list.length) return new Map();
  const [profiles, users] = await Promise.all([
    db.collection("profiles").find({ _id: { $in: list } }, { projection: { name: 1 } }).toArray(),
    db.collection("user").find({ _id: { $in: list.map((x) => new ObjectId(x)) } }, { projection: { name: 1, image: 1 } }).toArray(),
  ]);
  const pn = new Map(profiles.map((p) => [String(p._id), p.name]));
  return new Map(users.map((u) => [String(u._id), { name: pn.get(String(u._id)) || u.name || "Member", image: u.image || null }]));
}

/**
 * Resolve a conversation for `me`. Throws 404 for anything `me` may not see.
 * @returns {Promise<{kind, id, key, title, image, state, open, request, teamId?}>}
 */
export async function resolveThread(db, me, kind, id) {
  me = String(me);
  if (!isId(id)) throw unavailable();
  if (kind === "team") {
    const team = await db.collection("teams").findOne({ _id: new ObjectId(id), memberIds: me }, { projection: { name: 1, memberIds: 1 } });
    if (!team) throw unavailable();
    return { kind, id, key: threadKey(kind, me, id), title: team.name, image: null, state: "open", open: true, request: null, memberCount: team.memberIds.length };
  }
  if (kind !== "direct" || id === me) throw unavailable();
  const pair = pairKey(me, id);
  const [who, connection, request] = await Promise.all([
    people(db, [id]),
    db.collection("connections").findOne({ pair, status: "accepted" }, { projection: { _id: 1 } }),
    db.collection("messageRequests").findOne({ _id: pair }),
  ]);
  const person = who.get(id);
  if (!person) throw unavailable();
  const open = Boolean(connection) || request?.status === "accepted";
  let state = "can_request";
  if (open) state = "open";
  else if (request?.status === "pending") state = request.sender === me ? "pending_out" : "pending_in";
  else if (request?.status === "rejected") state = "rejected";
  return {
    kind,
    id,
    key: threadKey(kind, me, id),
    title: person.name,
    image: person.image,
    state,
    open,
    connected: Boolean(connection),
    request: request ? { sender: request.sender, recipient: request.recipient, text: request.text, status: request.status, createdAt: request.createdAt } : null,
  };
}

/** Latest messages of a resolved thread, oldest first; a direct request's intro comes first. */
export async function readHistory(db, me, thread) {
  const docs = await db.collection("messages").find({ thread: thread.key }).sort({ _id: -1 }).limit(HISTORY_LIMIT).toArray();
  docs.reverse();
  const rows = docs.map((d) => ({ id: String(d._id), senderId: d.senderId, text: d.text, at: d.createdAt.toISOString() }));
  if (thread.request && docs.length < HISTORY_LIMIT) {
    rows.unshift({ id: `request-${thread.key}`, senderId: thread.request.sender, text: thread.request.text, at: new Date(thread.request.createdAt).toISOString(), intro: true });
  }
  const names = await people(db, [...rows.map((r) => r.senderId)]);
  return rows.map((r) => ({ ...r, name: names.get(r.senderId)?.name || "Member", mine: r.senderId === String(me) }));
}

/** Thread + history, and mark it read for `me`. */
export async function openThread(db, me, kind, id) {
  const thread = await resolveThread(db, me, kind, id);
  const messages = await readHistory(db, me, thread);
  const last = messages.at(-1);
  if (last && !last.intro) {
    await db.collection("messageReads").updateOne(
      { _id: `${me}|${thread.key}` },
      { $max: { lastId: last.id }, $set: { userId: String(me), thread: thread.key, at: new Date() } },
      { upsert: true },
    );
  }
  return { thread: publicThread(thread, me), messages };
}

function publicThread(t, me) {
  return {
    kind: t.kind,
    id: t.id,
    key: t.key,
    title: t.title,
    image: t.image,
    state: t.state,
    open: t.open,
    memberCount: t.memberCount,
    incoming: t.request?.recipient === String(me) && t.state === "pending_in",
  };
}

const conflict = (code, message) => new MessageError(409, code, message);

/** send | accept | reject. Returns the updated thread view. */
export async function writeMessage(db, me, body) {
  me = String(me);
  const thread = await resolveThread(db, me, body.kind, body.id);
  if (body.action === "send") {
    const text = String(body.text || "").trim();
    if (!text || text.length > TEXT_MAX) throw new MessageError(400, "bad_text", `Write between 1 and ${TEXT_MAX} characters.`);
    if (thread.open) {
      await db.collection("messages").insertOne({
        thread: thread.key,
        kind: thread.kind,
        ...(thread.kind === "direct" ? { users: [me, thread.id].sort() } : { teamId: thread.id }),
        senderId: me,
        text,
        createdAt: new Date(),
      });
      return openThread(db, me, body.kind, body.id);
    }
    if (thread.state === "pending_out") throw conflict("request_pending", "Your message request is waiting for a reply.");
    if (thread.state === "pending_in") throw conflict("request_incoming", "Accept their message request to reply.");
    if (thread.state === "rejected") throw conflict("request_rejected", "Your message request was declined. You can message once you're connected.");
    // can_request: one atomic upsert per pair; concurrent attempts collapse into one document.
    const pair = pairKey(me, thread.id);
    let created = false;
    try {
      const res = await db.collection("messageRequests").updateOne(
        { _id: pair },
        { $setOnInsert: { users: [me, thread.id].sort(), sender: me, recipient: thread.id, text, status: "pending", createdAt: new Date() } },
        { upsert: true },
      );
      created = Boolean(res.upsertedCount);
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
    if (!created) throw conflict("request_exists", "A message request between you already exists. Refresh to see it.");
    await notify(db, {
      userId: thread.id,
      category: "social",
      type: "message_request",
      actorId: me,
      subject: await displayName(db, me),
      text: "sent you a message request.",
      link: "/messages?tab=requests",
      refId: me,
      dedupeKey: `message_request:${pair}`,
    });
    return openThread(db, me, body.kind, body.id);
  }
  if (body.kind !== "direct") throw unavailable();
  const pair = pairKey(me, thread.id);
  const accept = body.action === "accept";
  const res = await db
    .collection("messageRequests")
    .updateOne({ _id: pair, recipient: me, status: "pending" }, { $set: { status: accept ? "accepted" : "rejected", decidedAt: new Date() } });
  if (!res.modifiedCount) throw conflict("no_request", "There's no pending message request from this member.");
  if (accept) {
    await notify(db, {
      userId: thread.id,
      category: "social",
      type: "message_request_accepted",
      actorId: me,
      subject: await displayName(db, me),
      text: "accepted your message request.",
      link: `/messages?kind=direct&id=${me}`,
      refId: me,
    });
  }
  return openThread(db, me, body.kind, body.id);
}

/** Inbox for the three tabs. Membership and connections are read live. */
export async function inbox(db, me) {
  me = String(me);
  const [connections, requests, teams, lastDirect] = await Promise.all([
    db.collection("connections").find({ users: me, status: "accepted" }, { projection: { users: 1 } }).limit(500).toArray(),
    db.collection("messageRequests").find({ users: me }).sort({ createdAt: -1 }).limit(500).toArray(),
    db.collection("teams").find({ memberIds: me }, { projection: { name: 1, updatedAt: 1, createdAt: 1 } }).sort({ updatedAt: -1 }).limit(100).toArray(),
    db
      .collection("messages")
      .aggregate([
        { $match: { users: me } },
        { $sort: { _id: -1 } },
        { $group: { _id: "$thread", last: { $first: "$$ROOT" } } },
        { $limit: 500 },
      ])
      .toArray(),
  ]);
  const teamKeys = teams.map((t) => `team:${t._id}`);
  const [lastTeam, reads] = await Promise.all([
    teamKeys.length
      ? db
          .collection("messages")
          .aggregate([{ $match: { thread: { $in: teamKeys } } }, { $sort: { _id: -1 } }, { $group: { _id: "$thread", last: { $first: "$$ROOT" } } }])
          .toArray()
      : [],
    db.collection("messageReads").find({ userId: me }).toArray(),
  ]);
  const readMap = new Map(reads.map((r) => [r.thread, r.lastId]));
  const lastMap = new Map([...lastDirect, ...lastTeam].map((g) => [g._id, g.last]));
  const connected = new Set(connections.map((c) => c.users.find((u) => u !== me)));
  const reqByPeer = new Map(requests.map((r) => [r.users.find((u) => u !== me), r]));

  const peers = new Set([...connected]);
  for (const g of lastDirect) peers.add(g.last.users.find((u) => u !== me));
  for (const [peer] of reqByPeer) peers.add(peer);
  const names = await people(db, [...peers]);

  const preview = (last, req) => {
    if (last) return { text: last.text.slice(0, 90), at: last.createdAt.toISOString(), unread: last.senderId !== me && String(last._id) > (readMap.get(last.thread) || "") };
    if (req) return { text: req.text.slice(0, 90), at: req.createdAt.toISOString(), unread: false };
    return { text: "", at: null, unread: false };
  };

  const direct = [];
  const incoming = [];
  for (const peer of peers) {
    const person = names.get(peer);
    if (!person) continue;
    const req = reqByPeer.get(peer);
    const isConnected = connected.has(peer);
    const key = threadKey("direct", me, peer);
    const last = lastMap.get(key);
    let status = "";
    if (!isConnected && req?.status === "pending") status = req.sender === me ? "Request sent" : "Request received";
    else if (!isConnected && req?.status === "rejected") status = req.sender === me ? "Request declined" : "You declined";
    const row = { id: peer, title: person.name, image: person.image, status, ...preview(last, req) };
    if (status === "Request received") incoming.push({ ...row, unread: true });
    // Connected peers without any history stay out of the list until someone writes.
    else if (last || req || !isConnected) direct.push(row);
  }
  const byRecent = (a, b) => String(b.at || "").localeCompare(String(a.at || ""));
  direct.sort(byRecent);
  incoming.sort(byRecent);
  const teamRows = teams
    .map((t) => {
      const key = `team:${t._id}`;
      const last = lastMap.get(key);
      return { id: String(t._id), title: t.name, image: null, status: "", ...preview(last, null), at: last ? last.createdAt.toISOString() : (t.createdAt || t.updatedAt || new Date(0)).toISOString() };
    })
    .sort(byRecent);
  return { direct, requests: incoming, teams: teamRows, requestCount: incoming.length };
}
