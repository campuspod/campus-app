import "server-only";
import { ObjectId } from "mongodb";
import { escapeRegex } from "./profiles";
import { withTransaction } from "./cms";
import { canOrganize } from "./hackathons";
import { notifyMany } from "./notifications";

export class EventError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const err = (s, c, m) => new EventError(s, c, m);
const NOT_FOUND = () => err(404, "not_found", "This event doesn't exist.");
const isAdmin = (u) => Array.isArray(u?.roles) && u.roles.includes("admin");

function oid(id) {
  if (!ObjectId.isValid(id)) throw NOT_FOUND();
  return new ObjectId(id);
}

async function ownedEvent(db, user, id) {
  const e = await db.collection("events").findOne({ _id: oid(id) });
  if (!e) throw NOT_FOUND();
  if (!e.organizerIds.includes(String(user.id)) && !isAdmin(user)) throw err(403, "forbidden", "You don't organize this event.");
  return e;
}

// ---------- organizer ----------

export async function createEvent(db, user, values) {
  if (!canOrganize(user)) throw err(403, "forbidden", "Only organizers can create events.");
  const now = new Date();
  const { insertedId } = await db.collection("events").insertOne({
    ...values,
    registeredCount: 0,
    status: "draft",
    organizerIds: [String(user.id)],
    version: 1,
    createdAt: now,
    updatedAt: now,
  });
  return String(insertedId);
}

export async function updateEvent(db, user, id, version, values) {
  const e = await ownedEvent(db, user, id);
  if (e.status === "cancelled") throw err(409, "cancelled", "Cancelled events can't be edited.");
  if (values.capacity !== null && values.capacity < e.registeredCount) {
    throw err(422, "capacity_below_registered", `${e.registeredCount} people are already registered. Capacity can't go below that.`);
  }
  const res = await db
    .collection("events")
    .updateOne({ _id: e._id, version, status: { $ne: "cancelled" } }, { $set: { ...values, updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount !== 1) throw err(409, "stale", "This event changed since you opened it. Reload and try again.");
}

export async function publishEvent(db, user, id) {
  const e = await ownedEvent(db, user, id);
  if (e.registrationClosesAt <= new Date()) throw err(422, "dates_passed", "Registration close date has passed. Update the dates first.");
  const res = await db.collection("events").updateOne({ _id: e._id, status: "draft" }, { $set: { status: "published", publishedAt: new Date(), updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount !== 1) throw err(409, "wrong_status", "Only drafts can be published.");
}

export async function cancelEvent(db, user, id, reason) {
  const e = await ownedEvent(db, user, id);
  const res = await db
    .collection("events")
    .updateOne({ _id: e._id, status: { $ne: "cancelled" } }, { $set: { status: "cancelled", cancelReason: reason || "", updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount !== 1) throw err(409, "wrong_status", "This event is already cancelled.");
  await db.collection("auditLog").insertOne({ at: new Date(), actorId: String(user.id), action: "event.cancel", target: { type: "event", id: e._id }, details: { attendees: e.registeredCount } });
  const attendees = await db.collection("eventRegistrations").find({ eventId: e._id, status: "registered" }, { projection: { userId: 1 } }).toArray();
  await notifyMany(db, attendees.map((a) => a.userId), {
    category: "event",
    type: "event_cancelled",
    actorId: String(user.id),
    subject: e.title,
    text: "was cancelled.",
    link: `/events/${e._id}`,
    refId: String(e._id),
  });
}

export async function organizerEvents(db, user) {
  const filter = isAdmin(user) ? {} : { organizerIds: String(user.id) };
  const docs = await db.collection("events").find(filter, { projection: { title: 1, status: 1, startsAt: 1, registeredCount: 1, capacity: 1 } }).sort({ startsAt: -1 }).limit(200).toArray();
  return docs.map((d) => ({ id: String(d._id), title: d.title, status: d.status, startsAt: d.startsAt.toISOString(), registeredCount: d.registeredCount, capacity: d.capacity }));
}

export async function getEventForOrganizer(db, user, id) {
  const e = await ownedEvent(db, user, id);
  const regs = await db.collection("eventRegistrations").find({ eventId: e._id, status: "registered" }).sort({ createdAt: 1 }).limit(10000).toArray();
  const ids = regs.map((r) => r.userId).filter((u) => ObjectId.isValid(u));
  const users = await db.collection("user").find({ _id: { $in: ids.map((u) => new ObjectId(u)) } }, { projection: { name: 1 } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u.name || "Member"]));
  const iso = (d) => d.toISOString();
  return {
    id: String(e._id),
    version: e.version,
    status: e.status,
    cancelReason: e.cancelReason || "",
    registeredCount: e.registeredCount,
    attendees: regs.map((r) => ({ id: r.userId, name: byId.get(r.userId) || "Member", registeredAt: iso(r.createdAt) })),
    values: {
      title: e.title,
      summary: e.summary,
      description: e.description || "",
      category: e.category,
      mode: e.mode,
      location: e.location,
      startsAt: iso(e.startsAt),
      endsAt: iso(e.endsAt),
      registrationClosesAt: iso(e.registrationClosesAt),
      capacity: e.capacity ?? "",
      joinLink: e.joinLink || "",
    },
  };
}

// ---------- students ----------

function cardView(e) {
  return {
    id: String(e._id),
    title: e.title,
    summary: e.summary,
    category: e.category,
    mode: e.mode,
    location: e.location,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    registrationClosesAt: e.registrationClosesAt.toISOString(),
    seatsLeft: e.capacity == null ? null : Math.max(0, e.capacity - e.registeredCount),
    status: e.status,
  };
}

export async function discoverEvents(db, { q = "", category = "", mode = "", when = "" } = {}, now = new Date()) {
  const filter = { status: "published", endsAt: { $gt: now } };
  if (category) filter.category = category;
  if (mode) filter.mode = mode;
  const week = new Date(now.getTime() + 7 * 86400000);
  const month = new Date(now.getTime() + 31 * 86400000);
  if (when === "week") filter.startsAt = { $lte: week };
  if (when === "month") filter.startsAt = { $lte: month };
  if (when === "later") filter.startsAt = { $gt: month };
  const text = q.trim().slice(0, 60);
  if (text) {
    const rx = new RegExp(escapeRegex(text), "i");
    filter.$or = [{ title: rx }, { summary: rx }, { location: rx }];
  }
  const docs = await db.collection("events").find(filter).sort({ startsAt: 1 }).limit(60).toArray();
  return docs.map(cardView);
}

export async function getEventView(db, user, id) {
  if (!ObjectId.isValid(id)) return null;
  const e = await db.collection("events").findOne({ _id: new ObjectId(id) });
  if (!e) return null;
  const manages = e.organizerIds.includes(String(user.id)) || isAdmin(user);
  if (e.status === "draft" && !manages) return null;
  const reg = await db.collection("eventRegistrations").findOne({ eventId: e._id, userId: String(user.id), status: "registered" });
  const registered = Boolean(reg);
  return {
    ...cardView(e),
    description: e.description || "",
    capacity: e.capacity,
    cancelReason: e.status === "cancelled" ? e.cancelReason || "" : "",
    registered,
    manages,
    // The joining link is only for people who registered (and organizers).
    joinLink: registered || manages ? e.joinLink || "" : "",
    hasJoinLink: Boolean(e.joinLink),
  };
}

export async function myEvents(db, userId, now = new Date()) {
  const regs = await db.collection("eventRegistrations").find({ userId: String(userId), status: "registered" }).sort({ createdAt: -1 }).limit(200).toArray();
  const events = await db.collection("events").find({ _id: { $in: regs.map((r) => r.eventId) } }).toArray();
  const views = events.map(cardView);
  return {
    upcoming: views.filter((e) => new Date(e.endsAt) > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    past: views.filter((e) => new Date(e.endsAt) <= now).sort((a, b) => b.startsAt.localeCompare(a.startsAt)),
  };
}

export async function registerForEvent(client, db, userId, id) {
  const eventId = oid(id);
  userId = String(userId);
  const e = await db.collection("events").findOne({ _id: eventId }, { projection: { status: 1 } });
  if (!e || e.status === "draft") throw NOT_FOUND();
  return withTransaction(client, async (session) => {
    const now = new Date();
    try {
      await db.collection("eventRegistrations").insertOne({ eventId, userId, status: "registered", createdAt: now }, { session });
    } catch (e2) {
      if (e2?.code === 11000) throw err(409, "already_registered", "You're already registered.");
      throw e2;
    }
    const res = await db.collection("events").updateOne(
      {
        _id: eventId,
        status: "published",
        registrationClosesAt: { $gt: now },
        $or: [{ capacity: null }, { $expr: { $lt: ["$registeredCount", "$capacity"] } }],
      },
      { $inc: { registeredCount: 1 } },
      { session },
    );
    if (res.modifiedCount !== 1) {
      const ev = await db.collection("events").findOne({ _id: eventId }, { session, projection: { status: 1, registrationClosesAt: 1 } });
      if (ev.status === "cancelled") throw err(409, "cancelled", "This event was cancelled.");
      if (ev.registrationClosesAt <= now) throw err(409, "closed", "Registration has closed.");
      throw err(409, "full", "This event is full.");
    }
    return "registered";
  });
}

export async function cancelRegistration(client, db, userId, id) {
  const eventId = oid(id);
  return withTransaction(client, async (session) => {
    const reg = await db
      .collection("eventRegistrations")
      .findOneAndUpdate({ eventId, userId: String(userId), status: "registered" }, { $set: { status: "cancelled", cancelledAt: new Date() } }, { session });
    if (!reg) throw err(409, "not_registered", "You aren't registered for this event.");
    await db.collection("events").updateOne({ _id: eventId, registeredCount: { $gt: 0 } }, { $inc: { registeredCount: -1 } }, { session });
    return "cancelled";
  });
}
