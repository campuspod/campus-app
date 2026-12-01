// F33 admin staff profile + Admin badge. Throwaway in-memory replica set; test-only fixtures.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { getMemberProfile, getStaffProfile, saveStaffProfile } from "@/lib/server/profiles";
import { getPost } from "@/lib/server/posts";
import { staffProfileSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const ADMIN = new ObjectId();
const STUDENT = new ObjectId();

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("admin-profile-tests");
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of ["user", "profiles", "posts", "postComments", "postLikes", "connections", "postVotes"]) await db.collection(c).deleteMany({});
  await db.collection("user").insertMany([
    { _id: ADMIN, name: "Test Admin", email: "admin@example.test", roles: ["admin"] },
    { _id: STUDENT, name: "Test Student", email: "student@example.test", roles: ["student"] },
  ]);
  await db.collection("profiles").insertOne({ _id: String(STUDENT), name: "Test Student", program: "CSE", skills: ["Java"], completedAt: new Date() });
});

describe("staff profile", () => {
  it("schema allows only staff fields", () => {
    expect(staffProfileSchema.safeParse({ name: "Test Admin", title: "Co-founder" }).success).toBe(true);
    expect(staffProfileSchema.safeParse({ name: "Test Admin", title: "Co-founder", achievements: [] }).success).toBe(false);
    expect(staffProfileSchema.safeParse({ name: "T", title: "Co-founder" }).success).toBe(false);
    expect(staffProfileSchema.safeParse({ name: "Test Admin", title: "" }).success).toBe(false);
  });

  it("saves name, designation and bio only, and renames the account", async () => {
    await saveStaffProfile(db, String(ADMIN), { name: "Test Founder", title: "Co-founder", about: "Builds Campus Pod.", linkedin: "" });
    const p = await db.collection("profiles").findOne({ _id: String(ADMIN) });
    expect(p).toMatchObject({ kind: "staff", name: "Test Founder", title: "Co-founder", about: "Builds Campus Pod." });
    expect(p.skills).toBeUndefined();
    expect(p.achievements).toBeUndefined();
    expect((await db.collection("user").findOne({ _id: ADMIN })).name).toBe("Test Founder");
    expect(await getStaffProfile(db, { id: String(ADMIN), name: "x" })).toMatchObject({ title: "Co-founder" });
  });

  it("public profile marks admins only", async () => {
    await saveStaffProfile(db, String(ADMIN), { name: "Test Founder", title: "Co-founder", about: "", linkedin: "" });
    expect(await getMemberProfile(db, String(ADMIN))).toMatchObject({ admin: true, title: "Co-founder" });
    expect(await getMemberProfile(db, String(STUDENT))).toMatchObject({ admin: false, title: "" });
  });
});

describe("Admin badge on posts", () => {
  it("authors carry the server-side admin role and designation", async () => {
    await saveStaffProfile(db, String(ADMIN), { name: "Test Founder", title: "Co-founder", about: "", linkedin: "" });
    const base = { kind: "text", status: "active", createdAt: new Date(), likeCount: 0, commentCount: 0 };
    const a = await db.collection("posts").insertOne({ ...base, authorId: String(ADMIN), text: "A test-only admin post." });
    const s1 = await db.collection("posts").insertOne({ ...base, authorId: String(STUDENT), text: "A test-only student post." });
    await db.collection("postComments").insertOne({ postId: s1.insertedId, authorId: String(ADMIN), text: "Test-only admin comment.", status: "active", createdAt: new Date() });
    const byAdmin = await getPost(db, { id: String(ADMIN), roles: ["admin"] }, String(a.insertedId));
    const byStudent = await getPost(db, { id: String(STUDENT), roles: ["student"] }, String(s1.insertedId));
    expect(byAdmin.author).toMatchObject({ admin: true, title: "Co-founder", program: "" });
    expect(byStudent.author).toMatchObject({ admin: false, title: "", program: "CSE" });
    expect(byStudent.comments[0].author).toMatchObject({ admin: true, title: "Co-founder" });
  });
});
