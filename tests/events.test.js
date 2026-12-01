// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  cancelEvent,
  cancelRegistration,
  createEvent,
  discoverEvents,
  getEventForOrganizer,
  getEventView,
  myEvents,
  publishEvent,
  registerForEvent,
  updateEvent,
} from "@/lib/server/events";
import { eventCreateSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const COLS = ["user", "events", "eventRegistrations", "auditLog"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("event-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("eventRegistrations").createIndex({ eventId: 1, userId: 1 }, { unique: true, partialFilterExpression: { status: "registered" } });
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

const day = 86400000;
const at = (days) => new Date(Date.now() + days * day).toISOString();

async function person(name, roles = ["student"]) {
  const { insertedId } = await db.collection("user").insertOne({ name, roles });
  return { id: String(insertedId), roles };
}

const values = (extra = {}) =>
  eventCreateSchema.parse({
    values: {
      title: "Test Event",
      summary: "An event used only by tests.",
      category: "technology",
      mode: "on_campus",
      location: "Test hall",
      registrationClosesAt: at(1),
      startsAt: at(2),
      endsAt: at(2.1),
      capacity: "",
      joinLink: "https://example.org/join",
      ...extra,
    },
  }).values;

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

async function published(org, extra) {
  const id = await createEvent(db, org, values(extra));
  await publishEvent(db, org, id);
  return id;
}

describe("events", () => {
  it("only organizers create; only the event's organizer manages it", async () => {
    const student = await person("Student");
    const org = await person("Org", ["organizer"]);
    const other = await person("Other", ["organizer"]);
    expect((await failure(createEvent(db, student, values()))).status).toBe(403);
    const id = await createEvent(db, org, values());
    expect((await failure(publishEvent(db, other, id))).status).toBe(403);
    expect((await failure(getEventForOrganizer(db, other, id))).status).toBe(403);
    // Drafts are invisible to students.
    expect(await getEventView(db, student, id)).toBeNull();
    await publishEvent(db, org, id);
    expect((await getEventView(db, student, id)).title).toBe("Test Event");
  });

  it("validates date order and capacity", () => {
    const bad = (extra) => eventCreateSchema.safeParse({ values: { ...values(), ...extra, registrationClosesAt: extra.registrationClosesAt ?? at(1), startsAt: extra.startsAt ?? at(2), endsAt: extra.endsAt ?? at(2.1) } }).success;
    expect(bad({ registrationClosesAt: at(3) })).toBe(false);
    expect(bad({ endsAt: at(1.5) })).toBe(false);
    expect(bad({ capacity: 0 })).toBe(false);
    expect(bad({ joinLink: "http://insecure.example" })).toBe(false);
  });

  it("registers, refuses duplicates, cancels and re-registers; hides the join link until registered", async () => {
    const org = await person("Org", ["organizer"]);
    const s = await person("Student");
    const id = await published(org);
    expect((await getEventView(db, s, id)).joinLink).toBe("");
    expect(await registerForEvent(client, db, s.id, id)).toBe("registered");
    expect((await failure(registerForEvent(client, db, s.id, id))).code).toBe("already_registered");
    expect((await getEventView(db, s, id)).joinLink).toBe("https://example.org/join");
    expect((await myEvents(db, s.id)).upcoming).toHaveLength(1);
    await cancelRegistration(client, db, s.id, id);
    expect((await failure(cancelRegistration(client, db, s.id, id))).code).toBe("not_registered");
    await registerForEvent(client, db, s.id, id);
    const e = await db.collection("events").findOne({ _id: new ObjectId(id) });
    expect(e.registeredCount).toBe(1);
    expect((await getEventForOrganizer(db, org, id)).attendees.map((a) => a.name)).toEqual(["Student"]);
  });

  it("never exceeds capacity under concurrent registrations", async () => {
    const org = await person("Org", ["organizer"]);
    const id = await published(org, { capacity: 3 });
    const people = await Promise.all(Array.from({ length: 8 }, (_, i) => person(`S${i}`)));
    const results = await Promise.allSettled(people.map((p) => registerForEvent(client, db, p.id, id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect(results.filter((r) => r.status === "rejected").every((r) => r.reason.code === "full")).toBe(true);
    expect(await db.collection("eventRegistrations").countDocuments({ status: "registered" })).toBe(3);
    expect((await db.collection("events").findOne({ _id: new ObjectId(id) })).registeredCount).toBe(3);
    // Capacity can't be lowered below the registered count.
    expect((await failure(updateEvent(db, org, id, 2, values({ capacity: 2 })))).code).toBe("capacity_below_registered");
  });

  it("blocks registration after cancellation and after the close date", async () => {
    const org = await person("Org", ["organizer"]);
    const s = await person("Student");
    const id = await published(org);
    await cancelEvent(db, org, id, "Venue unavailable");
    expect((await failure(registerForEvent(client, db, s.id, id))).code).toBe("cancelled");
    expect((await getEventView(db, s, id)).cancelReason).toBe("Venue unavailable");
    const id2 = await published(org);
    await db.collection("events").updateOne({ _id: new ObjectId(id2) }, { $set: { registrationClosesAt: new Date(Date.now() - 1000) } });
    expect((await failure(registerForEvent(client, db, s.id, id2))).code).toBe("closed");
    expect(await db.collection("eventRegistrations").countDocuments()).toBe(0);
  });

  it("filters Discover by text, category, mode and date window", async () => {
    const org = await person("Org", ["organizer"]);
    await published(org, { title: "Robotics Talk", category: "technology", mode: "online", registrationClosesAt: at(1), startsAt: at(3), endsAt: at(3.1) });
    await published(org, { title: "Tree Planting", category: "environment", mode: "on_campus", registrationClosesAt: at(20), startsAt: at(40), endsAt: at(40.1) });
    const titles = async (f) => (await discoverEvents(db, f)).map((e) => e.title).sort();
    expect(await titles({})).toEqual(["Robotics Talk", "Tree Planting"]);
    expect(await titles({ q: "robot" })).toEqual(["Robotics Talk"]);
    expect(await titles({ category: "environment" })).toEqual(["Tree Planting"]);
    expect(await titles({ mode: "online" })).toEqual(["Robotics Talk"]);
    expect(await titles({ when: "week" })).toEqual(["Robotics Talk"]);
    expect(await titles({ when: "later" })).toEqual(["Tree Planting"]);
    expect(await titles({ q: "(" })).toEqual([]);
  });
});
