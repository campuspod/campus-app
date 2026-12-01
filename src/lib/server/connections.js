import "server-only";
import { ObjectId } from "mongodb";
import { displayName, notify } from "./notifications";

export class ConnectionError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const pairKey = (a, b) => [String(a), String(b)].sort().join(":");

/**
 * Relationship from `me`'s point of view:
 * none | self | outgoing (I asked) | incoming (they asked) | connected
 */
export async function connectionState(db, me, other) {
  if (String(me) === String(other)) return "self";
  const doc = await db.collection("connections").findOne({ pair: pairKey(me, other) });
  if (!doc) return "none";
  if (doc.status === "accepted") return "connected";
  return doc.requester === String(me) ? "outgoing" : "incoming";
}

async function assertMember(db, id) {
  const exists = ObjectId.isValid(id) && (await db.collection("user").findOne({ _id: new ObjectId(id) }, { projection: { _id: 1 } }));
  if (!exists) throw new ConnectionError(404, "not_found", "This member doesn't exist.");
}

/** @returns {Promise<"outgoing"|"connected">} */
export async function requestConnection(db, me, other) {
  me = String(me);
  other = String(other);
  if (me === other) throw new ConnectionError(400, "self", "You can't connect with yourself.");
  await assertMember(db, other);
  const pair = pairKey(me, other);
  const col = db.collection("connections");
  try {
    await col.insertOne({ pair, users: [me, other], requester: me, recipient: other, status: "pending", createdAt: new Date() });
    await notify(db, { userId: other, category: "team", type: "connection_request", actorId: me, subject: await displayName(db, me), text: "sent you a connection request.", link: `/profile/${me}`, refId: me });
    return "outgoing";
  } catch (err) {
    if (err?.code !== 11000) throw err;
  }
  // A relationship already exists. If they had asked me, both sides want it: accept.
  const accepted = await col.findOneAndUpdate(
    { pair, status: "pending", recipient: me },
    { $set: { status: "accepted", respondedAt: new Date() } },
  );
  if (accepted) {
    await notify(db, { userId: other, category: "team", type: "connection_accepted", actorId: me, subject: await displayName(db, me), text: "accepted your connection request.", link: `/profile/${me}`, refId: me });
    return "connected";
  }
  const state = await connectionState(db, me, other);
  if (state === "connected") throw new ConnectionError(409, "already_connected", "You're already connected.");
  throw new ConnectionError(409, "already_requested", "Your request is already waiting for a reply.");
}

export async function respondToRequest(db, me, other, accept) {
  const filter = { pair: pairKey(me, other), status: "pending", recipient: String(me) };
  const col = db.collection("connections");
  const ok = accept
    ? await col.findOneAndUpdate(filter, { $set: { status: "accepted", respondedAt: new Date() } })
    : await col.findOneAndDelete(filter);
  if (!ok) throw new ConnectionError(409, "no_request", "There's no pending request from this member.");
  if (accept) {
    await notify(db, { userId: String(other), category: "team", type: "connection_accepted", actorId: String(me), subject: await displayName(db, me), text: "accepted your connection request.", link: `/profile/${me}`, refId: String(me) });
  }
  return accept ? "connected" : "none";
}

export async function withdrawRequest(db, me, other) {
  const ok = await db.collection("connections").findOneAndDelete({ pair: pairKey(me, other), status: "pending", requester: String(me) });
  if (!ok) throw new ConnectionError(409, "no_request", "There's no pending request to withdraw.");
  return "none";
}

export async function removeConnection(db, me, other) {
  const ok = await db.collection("connections").findOneAndDelete({ pair: pairKey(me, other), status: "accepted" });
  if (!ok) throw new ConnectionError(409, "not_connected", "You aren't connected with this member.");
  return "none";
}

async function acceptedPeers(db, id) {
  const docs = await db
    .collection("connections")
    .find({ users: String(id), status: "accepted" }, { projection: { users: 1 } })
    .toArray();
  return new Set(docs.map((d) => d.users.find((u) => u !== String(id))));
}

export async function mutualCount(db, a, b) {
  if (String(a) === String(b)) return 0;
  const [pa, pb] = await Promise.all([acceptedPeers(db, a), acceptedPeers(db, b)]);
  let n = 0;
  for (const id of pa) if (pb.has(id)) n += 1;
  return n;
}

/** Incoming, outgoing and accepted, each with display names. */
export async function listConnections(db, me) {
  me = String(me);
  const docs = await db.collection("connections").find({ users: me }).sort({ createdAt: -1 }).limit(500).toArray();
  const otherIds = docs.map((d) => d.users.find((u) => u !== me));
  const ids = otherIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  const [users, profiles] = await Promise.all([
    db.collection("user").find({ _id: { $in: ids } }, { projection: { name: 1, image: 1 } }).toArray(),
    db.collection("profiles").find({ _id: { $in: otherIds } }, { projection: { name: 1, program: 1, gradYear: 1 } }).toArray(),
  ]);
  const userById = new Map(users.map((u) => [String(u._id), u]));
  const profileById = new Map(profiles.map((p) => [p._id, p]));
  const out = { incoming: [], outgoing: [], connected: [] };
  docs.forEach((d, i) => {
    const id = otherIds[i];
    const u = userById.get(id);
    if (!u) return;
    const p = profileById.get(id);
    const row = { id, name: p?.name || u.name || "Member", image: u.image || null, program: p?.program || "", gradYear: p?.gradYear ?? null, since: (d.respondedAt || d.createdAt).toISOString() };
    if (d.status === "accepted") out.connected.push(row);
    else if (d.requester === me) out.outgoing.push(row);
    else out.incoming.push(row);
  });
  return out;
}
