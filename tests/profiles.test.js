// Runs against a throwaway in-memory MongoDB. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { getMemberProfile, saveProfile, searchMembers, escapeRegex } from "@/lib/server/profiles";
import {
  connectionState,
  listConnections,
  mutualCount,
  removeConnection,
  requestConnection,
  respondToRequest,
  withdrawRequest,
} from "@/lib/server/connections";
import { profileSchema, connectionSchema } from "@/lib/server/schemas";
import { normalizeSocial } from "@/lib/shared/profile-rules";

let server;
let client;
let db;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("profile-tests");
  await db.collection("connections").createIndex({ pair: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of ["user", "profiles", "connections", "colleges"]) await db.collection(c).deleteMany({});
});

async function member(name = "Test Member") {
  const { insertedId } = await db.collection("user").insertOne({ name, email: `${new ObjectId()}@test.invalid`, mobile: "+910000000000" });
  return String(insertedId);
}

const values = (extra = {}) =>
  profileSchema.parse({
    values: {
      name: "Test Member",
      program: "Test Program",
      gradYear: "2027",
      city: "",
      about: "",
      github: "github.com/test-user",
      linkedin: "",
      skills: ["React", "react", "  Java "],
      achievements: [{ title: "Test award" }],
      projects: [{ title: "Test project", link: "https://example.org", description: "" }],
      certificates: [],
      ...extra,
    },
  }).values;

async function failure(promise) {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("expected an error");
}

describe("profile schema", () => {
  it("normalises socials, dedupes skills and coerces the year", () => {
    const v = values();
    expect(v.github).toBe("https://github.com/test-user");
    expect(v.skills).toEqual(["React", "Java"]);
    expect(v.gradYear).toBe(2027);
  });

  it("rejects wrong hosts, bad links and oversized lists", () => {
    const bad = (extra) => profileSchema.safeParse({ values: { ...values(), gradYear: "", ...extra } }).success;
    expect(bad({ github: "https://gitlab.com/x" })).toBe(false);
    expect(bad({ linkedin: "linkedin.com/company/x" })).toBe(false);
    expect(bad({ projects: [{ title: "Ok title", link: "javascript:alert(1)", description: "" }] })).toBe(false);
    expect(bad({ skills: Array.from({ length: 21 }, (_, i) => `s${i}`) })).toBe(false);
    expect(bad({ achievements: Array.from({ length: 11 }, () => ({ title: "Title" })) })).toBe(false);
    expect(bad({ extra: "field" })).toBe(false);
    expect(normalizeSocial("linkedin", "https://in.linkedin.com/in/test-user")).toBe("https://www.linkedin.com/in/test-user");
  });

  it("only accepts known connection actions and ids", () => {
    expect(connectionSchema.safeParse({ action: "request", userId: "x" }).success).toBe(false);
    expect(connectionSchema.safeParse({ action: "hack", userId: String(new ObjectId()) }).success).toBe(false);
  });
});

describe("profiles", () => {
  it("saves the owner's profile, syncs the display name and never exposes email or mobile", async () => {
    const id = await member("Old Name");
    await saveProfile(db, id, values({ name: "New Name" }));
    expect((await db.collection("user").findOne({ _id: new ObjectId(id) })).name).toBe("New Name");
    const view = await getMemberProfile(db, id);
    expect(view).toMatchObject({ name: "New Name", completed: true, skills: ["React", "Java"] });
    expect(view.projects[0].id).toBeTruthy();
    expect(JSON.stringify(view)).not.toMatch(/test\.invalid|\+91/);
    expect(await getMemberProfile(db, "not-an-id")).toBeNull();
  });

  it("searches by name prefix or exact skill and treats input literally", async () => {
    const a = await member();
    await saveProfile(db, a, values({ name: "Alpha Tester" }));
    expect((await searchMembers(db, "alp")).map((r) => r.name)).toEqual(["Alpha Tester"]);
    expect((await searchMembers(db, "java")).length).toBe(1);
    expect(await searchMembers(db, ".*")).toEqual([]);
    expect(await searchMembers(db, "a")).toEqual([]);
    expect(escapeRegex("a.b*")).toBe("a\\.b\\*");
  });
});

describe("connections", () => {
  it("runs request → accept → remove with the right states on both sides", async () => {
    const a = await member();
    const b = await member();
    expect(await requestConnection(db, a, b)).toBe("outgoing");
    expect(await connectionState(db, a, b)).toBe("outgoing");
    expect(await connectionState(db, b, a)).toBe("incoming");
    // Only the recipient can accept.
    expect((await failure(respondToRequest(db, a, b, true))).status).toBe(409);
    expect(await respondToRequest(db, b, a, true)).toBe("connected");
    expect(await connectionState(db, a, b)).toBe("connected");
    expect((await failure(requestConnection(db, a, b))).code).toBe("already_connected");
    expect(await removeConnection(db, b, a)).toBe("none");
    expect(await connectionState(db, a, b)).toBe("none");
  });

  it("supports decline and withdraw, and refuses self or unknown members", async () => {
    const a = await member();
    const b = await member();
    await requestConnection(db, a, b);
    expect((await failure(withdrawRequest(db, b, a))).status).toBe(409);
    expect(await withdrawRequest(db, a, b)).toBe("none");
    await requestConnection(db, a, b);
    expect(await respondToRequest(db, b, a, false)).toBe("none");
    expect((await failure(requestConnection(db, a, a))).status).toBe(400);
    expect((await failure(requestConnection(db, a, String(new ObjectId())))).status).toBe(404);
  });

  it("turns simultaneous cross-requests into one accepted connection", async () => {
    const a = await member();
    const b = await member();
    const results = await Promise.allSettled([
      requestConnection(db, a, b),
      requestConnection(db, b, a),
      requestConnection(db, a, b),
      requestConnection(db, b, a),
    ]);
    const docs = await db.collection("connections").find().toArray();
    expect(docs).toHaveLength(1);
    expect(docs[0].status).toBe("accepted");
    expect(results.some((r) => r.status === "fulfilled" && r.value === "connected")).toBe(true);
  });

  it("counts mutual connections and lists each side", async () => {
    const [a, b, c, d] = await Promise.all([member("A"), member("B"), member("C"), member("D")]);
    for (const [x, y] of [[a, c], [b, c], [a, d], [b, d]]) {
      await requestConnection(db, x, y);
      await respondToRequest(db, y, x, true);
    }
    await requestConnection(db, a, b);
    expect(await mutualCount(db, a, b)).toBe(2);
    const listA = await listConnections(db, a);
    expect(listA.connected).toHaveLength(2);
    expect(listA.outgoing.map((r) => r.id)).toEqual([b]);
    expect((await listConnections(db, b)).incoming.map((r) => r.id)).toEqual([a]);
  });
});
