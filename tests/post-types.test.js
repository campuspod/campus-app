// Runs against a throwaway in-memory MongoDB. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { createPost, feed, getPost, votePoll } from "@/lib/server/posts";
import { browseMembers } from "@/lib/server/profiles";
import { postCreateSchema, postActionSchema } from "@/lib/server/schemas";

let server;
let client;
let db;
const COLS = ["user", "profiles", "colleges", "connections", "posts", "postLikes", "postComments", "pollVotes", "notifications", "notificationPrefs"];

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("post-type-tests");
  await db.collection("pollVotes").createIndex({ postId: 1, userId: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function person(name, collegeId = "college-a", profile = true) {
  const id = String((await db.collection("user").insertOne({ name, collegeId, roles: ["student"], email: `${name}@test.invalid` })).insertedId);
  if (profile) await db.collection("profiles").insertOne({ _id: id, name, nameLower: name.toLowerCase(), skills: ["React"], skillsLower: ["react"], completedAt: new Date() });
  return { id, collegeId, name };
}

const parse = (body) => postCreateSchema.parse(body);

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

describe("post schema", () => {
  it("validates each kind", () => {
    expect(postCreateSchema.safeParse({ kind: "code", code: { language: "python", source: "   " } }).success).toBe(false);
    expect(postCreateSchema.safeParse({ kind: "code", code: { language: "cobol", source: "x" } }).success).toBe(false);
    expect(parse({ kind: "code", code: { language: "python", source: "  def f():\n    pass" } }).code.source).toBe("  def f():\n    pass"); // indentation kept
    expect(postCreateSchema.safeParse({ kind: "achievement", achievement: { title: "x" } }).success).toBe(false);
    expect(postCreateSchema.safeParse({ kind: "achievement", achievement: { title: "Won it", link: "javascript:alert(1)" } }).success).toBe(false);
    expect(postCreateSchema.safeParse({ kind: "poll", text: "Q?", poll: { options: ["A"] } }).success).toBe(false);
    expect(postCreateSchema.safeParse({ kind: "poll", text: "Q?", poll: { options: ["A", "a"] } }).success).toBe(false);
    expect(postCreateSchema.safeParse({ kind: "poll", text: "Q?", poll: { options: ["A", "B", "C", "D", "E"] } }).success).toBe(false);
    expect(postCreateSchema.safeParse({ kind: "photo", text: "x" }).success).toBe(false); // no photo posts without uploads
    expect(postActionSchema.safeParse({ action: "vote", optionId: "o9" }).success).toBe(false);
  });
});

describe("post types", () => {
  it("stores and renders code and achievement posts", async () => {
    const a = await person("Asha");
    await createPost(db, a, parse({ kind: "code", text: "Two pointers", code: { language: "java", source: "int i = 0;" } }));
    await createPost(db, a, parse({ kind: "achievement", achievement: { title: "Hackathon finalist", link: "https://example.org/proof" } }));
    const { posts } = await feed(db, a);
    const byKind = Object.fromEntries(posts.map((p) => [p.kind, p]));
    expect(byKind.code.code).toEqual({ language: "java", source: "int i = 0;" });
    expect(byKind.achievement.achievement).toEqual({ title: "Hackathon finalist", link: "https://example.org/proof" });
  });

  it("allows one vote per member, counts concurrent votes exactly, and only for visible posts", async () => {
    const a = await person("Asha");
    const voters = await Promise.all(["B", "C", "D", "E"].map((n) => person(n)));
    const stranger = await person("Stranger", "college-z");
    const id = await createPost(db, a, parse({ kind: "poll", text: "Best language?", poll: { options: ["Java", "Python"] } }));
    await Promise.all([...voters.map((v) => votePoll(db, v, id, "o1")), votePoll(db, voters[0], id, "o0").catch(() => null)]);
    const post = await db.collection("posts").findOne({ _id: new ObjectId(id) });
    expect(post.poll.total).toBe(await db.collection("pollVotes").countDocuments());
    expect(post.poll.options.reduce((n, o) => n + o.votes, 0)).toBe(post.poll.total);
    expect((await failure(votePoll(db, voters[1], id, "o0"))).code).toBe("already_voted");
    expect((await failure(votePoll(db, stranger, id, "o0"))).status).toBe(404);
    expect((await failure(votePoll(db, a, id, "o3"))).status).toBe(400);
    const seen = await getPost(db, voters[1], id);
    expect(seen.poll.myVote).toBe("o1");
    expect((await getPost(db, a, id)).poll.myVote).toBeNull();
  });
});

describe("explore students", () => {
  it("shows completed profiles from my college or all, never me, with connection state", async () => {
    const me = await person("Me");
    const mate = await person("Mate");
    const other = await person("Other", "college-b");
    await person("NoProfile", "college-a", false);
    await db.collection("connections").insertOne({ pair: [me.id, mate.id].sort().join(":"), users: [me.id, mate.id], requester: me.id, status: "pending" });
    const mine = await browseMembers(db, me, { scope: "college" });
    expect(mine.map((r) => [r.name, r.state])).toEqual([["Mate", "outgoing"]]);
    const all = await browseMembers(db, me, { scope: "all" });
    expect(all.map((r) => r.name).sort()).toEqual(["Mate", "Other"]);
    expect(JSON.stringify(all)).not.toContain("@test.invalid");
    expect((await browseMembers(db, me, { scope: "all", q: "oth" })).map((r) => r.name)).toEqual(["Other"]);
    expect((await browseMembers(db, me, { scope: "all", q: "react" })).length).toBe(2);
    expect(other.id).toBeTruthy();
  });
});
