// F16 Messages. Runs against a throwaway in-memory replica set (team joins use a
// transaction). Every member, team and message here is test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { inbox, openThread, resolveThread, writeMessage } from "@/lib/server/messages";
import { requestConnection, respondToRequest, removeConnection } from "@/lib/server/connections";
import { createTeam, decideRequest, leaveTeam, removeMember, requestToJoin } from "@/lib/server/teams";
import { messageThreadQuery, messageWriteSchema, teamCreateSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("message-tests");
  await db.collection("connections").createIndex({ pair: 1 }, { unique: true });
  await db.collection("teamRequests").createIndex({ teamId: 1, userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
  for (const c of ["teams", "user", "profiles", "messages", "messageRequests", "messageReads", "notifications"]) await db.createCollection(c);
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of ["teams", "teamRequests", "user", "profiles", "connections", "messages", "messageRequests", "messageReads", "notifications"]) await db.collection(c).deleteMany({});
});

async function member(name) {
  const { insertedId } = await db.collection("user").insertOne({ name });
  const id = String(insertedId);
  await db.collection("profiles").insertOne({ _id: id, name, completedAt: new Date() });
  return { id, collegeId: null };
}

async function connect(a, b) {
  await requestConnection(db, a.id, b.id);
  await respondToRequest(db, b.id, a.id, true);
}

const send = (me, kind, id, text) => writeMessage(db, me.id, { action: "send", kind, id, text });
const decide = (me, other, action) => writeMessage(db, me.id, { action, kind: "direct", id: other.id });
const texts = (view) => view.messages.map((m) => m.text);

async function failure(promise) {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("expected an error");
}

const teamValues = teamCreateSchema.parse({
  values: {
    name: "Test Team",
    type: "startup",
    summary: "A test team building a test thing.",
    workMode: "remote",
    commitment: "5 hours per week",
    status: "recruiting",
    roles: [{ title: "Test Role", skills: ["React"], openings: 3, contribution: "" }],
  },
}).values;

describe("schema", () => {
  it("validates sends and decisions", () => {
    const id = new ObjectId().toHexString();
    expect(messageWriteSchema.safeParse({ action: "send", kind: "direct", id, text: "  hi  " }).data.text).toBe("hi");
    expect(messageWriteSchema.safeParse({ action: "send", kind: "direct", id, text: "   " }).success).toBe(false);
    expect(messageWriteSchema.safeParse({ action: "send", kind: "direct", id, text: "x".repeat(2001) }).success).toBe(false);
    expect(messageWriteSchema.safeParse({ action: "send", kind: "direct", id, text: "hi", senderId: id }).success).toBe(false);
    expect(messageWriteSchema.safeParse({ action: "accept", kind: "team", id }).success).toBe(false);
    expect(messageWriteSchema.safeParse({ action: "send", kind: "direct", id: "../x", text: "hi" }).success).toBe(false);
    expect(messageThreadQuery.safeParse({ kind: "group", id }).success).toBe(false);
  });
});

describe("1 · connected members", () => {
  it("exchange messages immediately in one conversation per pair", async () => {
    const a = await member("Test A");
    const b = await member("Test B");
    await connect(a, b);
    expect((await resolveThread(db, a.id, "direct", b.id)).state).toBe("open");
    await send(a, "direct", b.id, "hello from a");
    const view = await send(b, "direct", a.id, "hello from b");
    expect(texts(view)).toEqual(["hello from a", "hello from b"]);
    expect(view.messages.map((m) => m.mine)).toEqual([false, true]);
    // Both sides resolve to the same derived thread.
    const ka = (await resolveThread(db, a.id, "direct", b.id)).key;
    expect((await resolveThread(db, b.id, "direct", a.id)).key).toBe(ka);
    expect(await db.collection("messages").distinct("thread")).toEqual([ka]);
    // Unread in B's inbox until B opens it... B wrote last, so A has the unread.
    const boxA = await inbox(db, a.id);
    expect(boxA.direct.map((r) => [r.title, r.unread])).toEqual([["Test B", true]]);
    await openThread(db, a.id, "direct", b.id);
    expect((await inbox(db, a.id)).direct[0].unread).toBe(false);
    expect(await db.collection("messageRequests").countDocuments()).toBe(0); // no request needed
  });
});

describe("2 · unconnected members", () => {
  it("can send one introductory request, then must wait", async () => {
    const a = await member("Test A");
    const b = await member("Test B");
    const view = await send(a, "direct", b.id, "hi, I saw your project");
    expect(view.thread.state).toBe("pending_out");
    expect(texts(view)).toEqual(["hi, I saw your project"]);
    expect(view.messages[0].intro).toBe(true);
    expect((await failure(send(a, "direct", b.id, "follow up"))).code).toBe("request_pending");
    // The recipient can't reply before deciding; the sender can't decide for them.
    expect((await failure(send(b, "direct", a.id, "reply"))).code).toBe("request_incoming");
    expect((await failure(decide(a, b, "accept"))).code).toBe("no_request");
    expect(await db.collection("messages").countDocuments()).toBe(0);
    const boxB = await inbox(db, b.id);
    expect(boxB.requests.map((r) => r.title)).toEqual(["Test A"]);
    expect(boxB.requestCount).toBe(1);
    expect((await inbox(db, a.id)).direct[0].status).toBe("Request sent");
    const notes = await db.collection("notifications").find({ userId: b.id }).toArray();
    expect(notes.map((n) => n.type)).toEqual(["message_request"]);
    expect(notes[0].link).toBe("/messages?tab=requests");
    // A message request is not a connection request.
    expect(await db.collection("connections").countDocuments()).toBe(0);
  });
});

describe("3 · accept, reject, connect later", () => {
  it("accept opens the chat and keeps the introduction", async () => {
    const a = await member("Test A");
    const b = await member("Test B");
    await send(a, "direct", b.id, "intro text");
    const view = await decide(b, a, "accept");
    expect(view.thread.state).toBe("open");
    expect((await failure(decide(b, a, "reject"))).code).toBe("no_request"); // decided once
    await send(b, "direct", a.id, "welcome");
    const after = await send(a, "direct", b.id, "thanks");
    expect(texts(after)).toEqual(["intro text", "welcome", "thanks"]);
    expect((await db.collection("notifications").findOne({ userId: a.id })).type).toBe("message_request_accepted");
    expect((await inbox(db, b.id)).requests).toEqual([]);
  });

  it("reject blocks messages; a later connection reopens the same conversation without a new request", async () => {
    const c = await member("Test C");
    const d = await member("Test D");
    await send(c, "direct", d.id, "intro");
    const rejected = await decide(d, c, "reject");
    expect(rejected.thread.state).toBe("rejected");
    expect((await failure(send(c, "direct", d.id, "again?"))).code).toBe("request_rejected");
    expect((await failure(send(d, "direct", c.id, "hm"))).code).toBe("request_rejected");
    expect((await inbox(db, c.id)).direct[0].status).toBe("Request declined");

    await connect(c, d);
    const key = (await resolveThread(db, c.id, "direct", d.id)).key;
    const view = await send(c, "direct", d.id, "now we're connected");
    expect(view.thread.key).toBe(key);
    expect(texts(view)).toEqual(["intro", "now we're connected"]);
    expect(await db.collection("messageRequests").countDocuments()).toBe(1);

    // Evaluated from the current connection: removing it blocks again.
    await removeConnection(db, c.id, d.id);
    expect((await failure(send(d, "direct", c.id, "still there?"))).code).toBe("request_rejected");
  });
});

describe("4 · team chats", () => {
  it("follow live membership: creator at once, joiners with history, leavers and removed members lose access", async () => {
    const lead = await member("Test Lead");
    const joiner = await member("Test Joiner");
    const other = await member("Test Other");
    const teamId = await createTeam(db, lead, teamValues);
    const team = await db.collection("teams").findOne({ _id: new ObjectId(teamId) });

    expect((await resolveThread(db, lead.id, "team", teamId)).open).toBe(true);
    expect((await inbox(db, lead.id)).teams.map((t) => t.title)).toEqual(["Test Team"]);
    await send(lead, "team", teamId, "kickoff notes");

    // A pending join request grants nothing.
    await requestToJoin(db, joiner.id, teamId, { roleId: team.roles[0].id, message: "I would like to join this test team." });
    expect((await failure(openThread(db, joiner.id, "team", teamId))).status).toBe(404);
    expect((await failure(send(joiner, "team", teamId, "let me in"))).status).toBe(404);

    const req = await db.collection("teamRequests").findOne({ userId: joiner.id, status: "pending" });
    await decideRequest(client, db, lead.id, teamId, String(req._id), true);
    const joined = await openThread(db, joiner.id, "team", teamId);
    expect(texts(joined)).toEqual(["kickoff notes"]);
    await send(joiner, "team", teamId, "hi team");

    await requestToJoin(db, other.id, teamId, { roleId: team.roles[0].id, message: "I would like to join this test team." });
    const req2 = await db.collection("teamRequests").findOne({ userId: other.id, status: "pending" });
    await decideRequest(client, db, lead.id, teamId, String(req2._id), true);
    expect(texts(await openThread(db, other.id, "team", teamId))).toEqual(["kickoff notes", "hi team"]);

    await leaveTeam(db, joiner.id, teamId);
    expect((await failure(openThread(db, joiner.id, "team", teamId))).status).toBe(404);
    expect((await failure(send(joiner, "team", teamId, "bye"))).status).toBe(404);
    expect((await inbox(db, joiner.id)).teams).toEqual([]);

    await removeMember(db, lead.id, teamId, other.id);
    expect((await failure(openThread(db, other.id, "team", teamId))).status).toBe(404);
    expect((await failure(send(other, "team", teamId, "hello?"))).status).toBe(404);
    expect(await db.collection("messages").countDocuments({ thread: `team:${teamId}` })).toBe(2);
  });

  it("works for teams created before F16 (no setup records)", async () => {
    const lead = await member("Test Lead");
    const { insertedId } = await db.collection("teams").insertOne({ name: "Older Test Team", leadId: lead.id, memberIds: [lead.id], members: [], roles: [], status: "paused", updatedAt: new Date() });
    const view = await send(lead, "team", String(insertedId), "first message");
    expect(texts(view)).toEqual(["first message"]);
  });
});

describe("5 · outsiders and concurrency", () => {
  it("can't read or write other people's conversations by id", async () => {
    const a = await member("Test A");
    const b = await member("Test B");
    const outsider = await member("Test Outsider");
    await connect(a, b);
    await send(a, "direct", b.id, "private a-b text");
    const lead = await member("Test Lead");
    const teamId = await createTeam(db, lead, teamValues);
    await send(lead, "team", teamId, "private team text");

    // A "direct" id is always the other member, so the outsider only ever reaches their own pair.
    const own = await openThread(db, outsider.id, "direct", a.id);
    expect(own.thread.key).not.toBe((await resolveThread(db, a.id, "direct", b.id)).key);
    expect(JSON.stringify(own)).not.toContain("private a-b text");
    expect((await failure(openThread(db, outsider.id, "team", teamId))).status).toBe(404);
    expect((await failure(send(outsider, "team", teamId, "intrusion"))).status).toBe(404);
    // Unknown, malformed, self and wrong-kind ids are all "unavailable".
    for (const [kind, id] of [["direct", new ObjectId().toHexString()], ["direct", outsider.id], ["direct", "not-an-id"], ["team", new ObjectId().toHexString()], ["group", a.id]]) {
      expect((await failure(openThread(db, outsider.id, kind, id))).status).toBe(404);
    }
    // A third party can't decide someone else's request.
    const c = await member("Test C");
    await send(c, "direct", b.id, "intro to b");
    expect((await failure(decide(outsider, c, "accept"))).status).toBe(409);
    expect((await db.collection("messageRequests").findOne({})).status).toBe("pending");
    const boxOutsider = await inbox(db, outsider.id);
    expect(JSON.stringify(boxOutsider)).not.toMatch(/private|intro to b/);
  });

  it("concurrent requests from both sides create one request; concurrent decisions apply once", async () => {
    const a = await member("Test A");
    const b = await member("Test B");
    const results = await Promise.allSettled([
      ...Array.from({ length: 6 }, (_, i) => send(a, "direct", b.id, `a${i}`)),
      ...Array.from({ length: 6 }, (_, i) => send(b, "direct", a.id, `b${i}`)),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected").every((r) => r.reason.status === 409)).toBe(true);
    expect(await db.collection("messageRequests").countDocuments()).toBe(1);
    const req = await db.collection("messageRequests").findOne({});
    const recipient = req.recipient === a.id ? a : b;
    const sender = recipient === a ? b : a;
    const decisions = await Promise.allSettled([decide(recipient, sender, "accept"), decide(recipient, sender, "reject"), decide(recipient, sender, "accept")]);
    expect(decisions.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.collection("notifications").countDocuments({ userId: recipient.id, type: "message_request" })).toBe(1);
  });
});
