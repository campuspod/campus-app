// Runs against a throwaway in-memory MongoDB. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { periodOf, periodRange } from "@/lib/shared/periods";
import { collegeOverview, collegeRankTables, facultyCollegeId, setCollegeRegion } from "@/lib/server/college-dashboard";
import { listRoleHolders, setFaculty } from "@/lib/server/roles";
import { studentStandings } from "@/lib/server/rankings";

let server;
let client;
let db;
const COLS = ["user", "profiles", "colleges", "quizAttempts", "dsaSubmissions", "dsaProblems", "hackathons", "hackathonRegistrations", "rankingSnapshots", "auditLog"];

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("college-dashboard-tests");
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

const now = periodOf();
const at = (ms = 3600_000) => new Date(periodRange(now)[0].getTime() + ms);

async function college(name, region) {
  return String((await db.collection("colleges").insertOne({ name, status: "approved", region, domains: [`${name.toLowerCase()}.invalid`] })).insertedId);
}
async function student(name, collegeId) {
  return String((await db.collection("user").insertOne({ name, collegeId, email: `${name.toLowerCase()}@test.invalid`, roles: ["student"] })).insertedId);
}
async function quiz(userId, score, when = at()) {
  await db.collection("quizAttempts").insertOne({ userId, status: "submitted", score, total: 5, submittedAt: when });
}

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

describe("faculty and regions", () => {
  it("assigns faculty to exactly one approved college, audited and revocable", async () => {
    const c1 = await college("Alpha", "Pune");
    await db.collection("user").insertOne({ name: "Prof", email: "prof@test.invalid", roles: [] });
    expect((await failure(setFaculty(db, { email: "nobody@test.invalid", collegeId: c1, grant: true, actorId: "admin" }))).status).toBe(404);
    expect((await failure(setFaculty(db, { email: "prof@test.invalid", collegeId: "0123456789abcdef01234567", grant: true, actorId: "admin" }))).status).toBe(400);
    await setFaculty(db, { email: "prof@test.invalid", collegeId: c1, grant: true, actorId: "admin" });
    let prof = await db.collection("user").findOne({ email: "prof@test.invalid" });
    expect(facultyCollegeId(prof)).toBe(c1);
    expect((await listRoleHolders(db, "faculty"))[0]).toMatchObject({ college: "Alpha" });
    await setFaculty(db, { email: "prof@test.invalid", grant: false, actorId: "admin" });
    prof = await db.collection("user").findOne({ email: "prof@test.invalid" });
    expect(facultyCollegeId(prof)).toBeNull();
    expect(prof.facultyCollegeId).toBeUndefined();
    expect(await db.collection("auditLog").countDocuments()).toBe(2);
  });

  it("only accepts listed regions on approved colleges", async () => {
    const c1 = await college("Alpha");
    expect((await failure(setCollegeRegion(db, "admin", c1, "Atlantis"))).status).toBe(400);
    await setCollegeRegion(db, "admin", c1, "Pune");
    expect((await db.collection("colleges").findOne({})).region).toBe("Pune");
  });
});

describe("college overview", () => {
  it("ranks the college regionally and in India and counts unique participants in the period", async () => {
    const a = await college("Alpha", "Pune");
    const b = await college("Beta", "Pune");
    const c = await college("Gamma", "Chennai");
    const [a1, a2, a3] = [await student("A1", a), await student("A2", a), await student("A3", a)];
    const [b1, c1] = [await student("B1", b), await student("C1", c)];
    await quiz(a1, 2);
    await quiz(a1, 1, at(7200_000)); // same student twice → one participant
    await quiz(a2, 1);
    await quiz(a3, 5, new Date(periodRange(now)[0].getTime() - 86400_000)); // previous month: not counted
    await quiz(b1, 5);
    await quiz(c1, 9);
    await db.collection("dsaSubmissions").insertOne({ userId: a2, kind: "run", verdict: "wrong_answer", createdAt: at() });
    const h = (await db.collection("hackathons").insertOne({ status: "published", startsAt: at(), endsAt: at(86400_000) })).insertedId;
    await db.collection("hackathonRegistrations").insertOne({ hackathonId: h, status: "approved", memberIds: [a1, a2, b1] });

    const o = await collegeOverview(db, a, now);
    expect(o.registered).toBe(3);
    expect(o.participation).toEqual({ quizzes: 2, dsa: 1, hackathons: 2 });
    expect(o.india).toMatchObject({ rank: 3, of: 3, points: 40 }); // Gamma 90, Beta 50, Alpha 40
    expect(o.regional).toMatchObject({ rank: 2, of: 2 }); // Pune: Beta 50, Alpha 40
    expect(o.students.map((s) => s.name)).toEqual(["A1", "A2"]); // only this college's students
    const tables = await collegeRankTables(db, a, now);
    expect(tables.india.map((r) => r.name)).toEqual(["Gamma", "Beta", "Alpha"]);
    expect(tables.regional.map((r) => [r.name, r.rank])).toEqual([
      ["Beta", 1],
      ["Alpha", 2],
    ]);
  });

  it("scopes student rankings to the viewer's region", async () => {
    const a = await college("Alpha", "Pune");
    const b = await college("Beta", "Pune");
    const c = await college("Gamma", "Chennai");
    const [a1, b1, c1] = [await student("A1", a), await student("B1", b), await student("C1", c)];
    await quiz(a1, 1);
    await quiz(b1, 2);
    await quiz(c1, 3);
    const r = await studentStandings(db, { id: a1, collegeId: a }, { scope: "region" });
    expect(r.region).toBe("Pune");
    expect(r.rows.map((x) => [x.name, x.rank])).toEqual([
      ["B1", 1],
      ["A1", 2],
    ]);
  });
});
