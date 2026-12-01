// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { getPrefs, listNotifications, markAllRead, markRead, notify, savePrefs, unreadCount } from "@/lib/server/notifications";
import { requestConnection, respondToRequest } from "@/lib/server/connections";
import { createPost, toggleLike } from "@/lib/server/posts";
import { createTeam, decideRequest, requestToJoin } from "@/lib/server/teams";
import { teamCreateSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const COLS = ["user", "profiles", "connections", "notifications", "notificationPrefs", "posts", "postLikes", "teams", "teamRequests"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("notification-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("connections").createIndex({ pair: 1 }, { unique: true });
  await db.collection("postLikes").createIndex({ postId: 1, userId: 1 }, { unique: true });
  await db.collection("notifications").createIndex({ userId: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } });
  await db.collection("teamRequests").createIndex({ teamId: 1, userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function person(name, collegeId = "college-a") {
  const { insertedId } = await db.collection("user").insertOne({ name, collegeId, roles: ["student"] });
  const id = String(insertedId);
  await db.collection("profiles").insertOne({ _id: id, name, completedAt: new Date() });
  return { id, collegeId, name };
}

const base = { category: "team", type: "test", subject: "Someone", text: "did a thing.", link: "/home" };

describe("notify", () => {
  it("never notifies yourself, rejects external links, and respects preferences", async () => {
    const a = await person("A");
    const b = await person("B");
    expect(await notify(db, { ...base, userId: a.id, actorId: a.id })).toBe(false);
    expect(await notify(db, { ...base, userId: a.id, actorId: b.id, link: "https://evil.example" })).toBe(false);
    expect(await notify(db, { ...base, userId: a.id, actorId: b.id, link: "//evil.example" })).toBe(false);
    await savePrefs(db, a.id, { ...(await getPrefs(db, a.id)), team: false });
    expect(await notify(db, { ...base, userId: a.id, actorId: b.id })).toBe(false);
    expect(await notify(db, { ...base, userId: a.id, actorId: b.id, category: "hackathon" })).toBe(true);
    await savePrefs(db, a.id, { ...(await getPrefs(db, a.id)), inApp: false });
    expect(await notify(db, { ...base, userId: a.id, actorId: b.id, category: "hackathon" })).toBe(false);
    expect(await db.collection("notifications").countDocuments()).toBe(1);
  });

  it("can't enable email when email isn't configured", async () => {
    const a = await person("A");
    const saved = await savePrefs(db, a.id, { team: true, hackathon: true, event: true, social: true, quiz: true, inApp: true, email: true }, { emailAvailable: false });
    expect(saved.email).toBe(false);
  });

  it("scopes read state to the owner", async () => {
    const a = await person("A");
    const b = await person("B");
    await notify(db, { ...base, userId: a.id, actorId: b.id });
    await notify(db, { ...base, userId: a.id, actorId: b.id, link: "/teams" });
    const [first] = await listNotifications(db, a.id);
    expect(await markRead(db, b.id, first.id)).toBeNull(); // someone else's id: no effect
    expect(await unreadCount(db, a.id)).toBe(2);
    expect(await markRead(db, a.id, first.id)).toBe(first.link);
    expect(await unreadCount(db, a.id)).toBe(1);
    expect((await listNotifications(db, a.id, { unreadOnly: true })).length).toBe(1);
    expect(await markAllRead(db, a.id)).toBe(1);
    expect(await unreadCount(db, a.id)).toBe(0);
  });
});

describe("hooks", () => {
  it("notifies on connection request and acceptance", async () => {
    const a = await person("Asha");
    const b = await person("Bilal");
    await requestConnection(db, a.id, b.id);
    const [toB] = await listNotifications(db, b.id);
    expect(toB).toMatchObject({ type: "connection_request", subject: "Asha", refId: a.id, link: `/profile/${a.id}` });
    await respondToRequest(db, b.id, a.id, true);
    const [toA] = await listNotifications(db, a.id);
    expect(toA).toMatchObject({ type: "connection_accepted", subject: "Bilal" });
  });

  it("dedupes like notifications and skips liking your own post", async () => {
    const a = await person("A");
    const b = await person("B");
    const id = await createPost(db, a, "Post");
    await toggleLike(db, b, id, true);
    await toggleLike(db, b, id, false);
    await toggleLike(db, b, id, true);
    await toggleLike(db, a, id, true);
    expect(await db.collection("notifications").countDocuments({ userId: a.id, type: "post_like" })).toBe(1);
  });

  it("notifies the lead on a join request and the requester on the decision", async () => {
    const lead = await person("Lead");
    const s = await person("Student");
    const values = teamCreateSchema.parse({
      values: { name: "Test Team", type: "startup", summary: "A test team building a test thing.", workMode: "remote", commitment: "5 hours", status: "recruiting", roles: [{ title: "Dev", skills: ["x"], openings: 1 }] },
    }).values;
    const teamId = await createTeam(db, lead, values);
    const team = await db.collection("teams").findOne({ _id: new ObjectId(teamId) });
    await requestToJoin(db, s.id, teamId, { roleId: team.roles[0].id, message: "" });
    expect((await listNotifications(db, lead.id))[0]).toMatchObject({ type: "team_request", link: `/teams/${teamId}` });
    const req = await db.collection("teamRequests").findOne();
    await decideRequest(client, db, lead.id, teamId, String(req._id), true);
    expect((await listNotifications(db, s.id))[0]).toMatchObject({ type: "team_accepted", subject: "Test Team" });
  });
});
