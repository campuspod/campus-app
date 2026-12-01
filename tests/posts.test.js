// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  feed,
  getPost,
  moderate,
  openReportCount,
  reportPost,
  reportQueue,
  toggleLike,
} from "@/lib/server/posts";
import { postActionSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const COLS = ["user", "profiles", "connections", "posts", "postLikes", "postComments", "postReports", "auditLog"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("post-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("postLikes").createIndex({ postId: 1, userId: 1 }, { unique: true });
  await db.collection("postReports").createIndex({ postId: 1, reporterId: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

async function person(name, collegeId = "college-a", roles = ["student"]) {
  const { insertedId } = await db.collection("user").insertOne({ name, collegeId, roles });
  return { id: String(insertedId), collegeId, roles };
}

async function connect(a, b) {
  await db.collection("connections").insertOne({ pair: [a.id, b.id].sort().join(":"), users: [a.id, b.id], status: "accepted" });
}

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

describe("visibility", () => {
  it("shows posts to the same college and to connections, hides them from strangers", async () => {
    const author = await person("Author", "college-a");
    const classmate = await person("Classmate", "college-a");
    const friend = await person("Friend", "college-b");
    const stranger = await person("Stranger", "college-b");
    const admin = await person("Admin", null, ["admin"]);
    await connect(author, friend);
    const id = await createPost(db, author, "Hello campus");
    for (const viewer of [author, classmate, friend, admin]) expect((await getPost(db, viewer, id))?.text).toBe("Hello campus");
    expect(await getPost(db, stranger, id)).toBeNull();
    expect((await feed(db, stranger)).posts).toEqual([]);
    expect((await feed(db, friend)).posts.map((p) => p.text)).toEqual(["Hello campus"]);
    // Strangers can't interact either.
    expect((await failure(toggleLike(db, stranger, id, true))).status).toBe(404);
    expect((await failure(addComment(db, stranger, id, "hi"))).status).toBe(404);
    expect((await failure(reportPost(db, stranger, id, "spam"))).status).toBe(404);
  });

  it("orders newest first and pages with a cursor", async () => {
    const a = await person("A");
    for (let i = 0; i < 5; i += 1) {
      const id = await createPost(db, a, `post ${i}`);
      await db.collection("posts").updateOne({ _id: new ObjectId(id) }, { $set: { createdAt: new Date(Date.now() - (5 - i) * 1000) } });
    }
    const p1 = await feed(db, a, { limit: 2 });
    expect(p1.posts.map((p) => p.text)).toEqual(["post 4", "post 3"]);
    const p2 = await feed(db, a, { limit: 2, before: p1.next });
    expect(p2.posts.map((p) => p.text)).toEqual(["post 2", "post 1"]);
    const p3 = await feed(db, a, { limit: 2, before: p2.next });
    expect(p3.posts.map((p) => p.text)).toEqual(["post 0"]);
    expect(p3.next).toBeNull();
  });
});

describe("interactions", () => {
  it("keeps like counts exact under concurrent toggles", async () => {
    const a = await person("A");
    const b = await person("B");
    const id = await createPost(db, a, "Like me");
    await Promise.all(Array.from({ length: 6 }, () => toggleLike(db, b, id, true)));
    expect((await db.collection("posts").findOne({ _id: new ObjectId(id) })).likeCount).toBe(1);
    await Promise.all(Array.from({ length: 6 }, () => toggleLike(db, b, id, false)));
    expect((await db.collection("posts").findOne({ _id: new ObjectId(id) })).likeCount).toBe(0);
    await toggleLike(db, b, id, true);
    expect((await feed(db, b)).posts[0]).toMatchObject({ liked: true, likeCount: 1 });
  });

  it("enforces comment and post delete permissions", async () => {
    const a = await person("A");
    const b = await person("B");
    const c = await person("C");
    const id = await createPost(db, a, "Post");
    const cb = await addComment(db, b, id, "B's comment");
    const cc = await addComment(db, c, id, "C's comment");
    expect((await failure(deleteComment(db, c, id, cb))).status).toBe(403);
    await deleteComment(db, b, id, cb); // own comment
    await deleteComment(db, a, id, cc); // post author can moderate their thread
    const post = await getPost(db, a, id);
    expect(post.comments).toEqual([]);
    expect(post.commentCount).toBe(0);
    expect((await failure(deletePost(db, b, id))).status).toBe(403);
    await deletePost(db, a, id);
    expect(await getPost(db, b, id)).toBeNull();
  });

  it("reports once per member, not on your own post; schema rejects unknown reasons", async () => {
    const a = await person("A");
    const b = await person("B");
    const id = await createPost(db, a, "Questionable");
    expect((await failure(reportPost(db, a, id, "spam"))).code).toBe("own_post");
    await reportPost(db, b, id, "plagiarism", "Copied");
    expect((await failure(reportPost(db, b, id, "spam"))).code).toBe("already_reported");
    expect(postActionSchema.safeParse({ action: "report", reason: "boring" }).success).toBe(false);
  });
});

describe("moderation", () => {
  it("dismisses or removes with an audit entry; removed posts disappear", async () => {
    const admin = await person("Admin", null, ["admin"]);
    const a = await person("A");
    const [b, c] = await Promise.all([person("B"), person("C")]);
    const keep = await createPost(db, a, "Fine post");
    const bad = await createPost(db, a, "Bad post");
    await reportPost(db, b, keep, "spam");
    await reportPost(db, b, bad, "harassment");
    await reportPost(db, c, bad, "harassment", "Targets a student");
    expect(await openReportCount(db)).toBe(2);
    const queue = await reportQueue(db);
    expect(queue[0]).toMatchObject({ text: "Bad post", count: 2, reasons: ["harassment"] });

    await moderate(client, db, admin, keep, "dismiss");
    await moderate(client, db, admin, bad, "remove");
    expect((await failure(moderate(client, db, admin, bad, "remove"))).code).toBe("no_reports");
    expect(await openReportCount(db)).toBe(0);
    expect((await getPost(db, b, keep))?.text).toBe("Fine post");
    expect(await getPost(db, b, bad)).toBeNull();
    expect(await db.collection("auditLog").countDocuments()).toBe(2);
  });
});
