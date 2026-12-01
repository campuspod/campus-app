// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  createTeam,
  decideRequest,
  discoverTeams,
  getTeamView,
  leaveTeam,
  myRequests,
  myTeams,
  removeMember,
  requestToJoin,
  setTeamStatus,
  updateTeam,
  withdrawJoinRequest,
} from "@/lib/server/teams";
import { teamActionSchema, teamCreateSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("team-tests");
  await db.collection("teamRequests").createIndex({ teamId: 1, userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
  for (const c of ["teams", "user", "profiles"]) await db.createCollection(c);
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of ["teams", "teamRequests", "user", "profiles"]) await db.collection(c).deleteMany({});
});

async function member(name = "Test Member", { profile = true } = {}) {
  const { insertedId } = await db.collection("user").insertOne({ name });
  const id = String(insertedId);
  if (profile) await db.collection("profiles").insertOne({ _id: id, name, completedAt: new Date() });
  return { id, collegeId: null };
}

const teamValues = (extra = {}) =>
  teamCreateSchema.parse({
    values: {
      name: "Test Team",
      type: "startup",
      summary: "A test team building a test thing.",
      workMode: "remote",
      commitment: "5 hours per week",
      status: "recruiting",
      roles: [{ title: "Test Role", skills: ["React", "react", "Node"], openings: 1, contribution: "" }],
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

async function setup(extra) {
  const lead = await member("Lead");
  const id = await createTeam(db, lead, teamValues(extra));
  const team = await db.collection("teams").findOne({ _id: new ObjectId(id) });
  return { lead, id, roleId: team.roles[0].id };
}

describe("team schema", () => {
  it("dedupes skills and enforces limits and enums", () => {
    expect(teamValues().roles[0].skills).toEqual(["React", "Node"]);
    const bad = (extra) => teamCreateSchema.safeParse({ values: { ...teamValues(), ...extra } }).success;
    expect(bad({ type: "dao" })).toBe(false);
    expect(bad({ roles: [] })).toBe(false);
    expect(bad({ roles: [{ title: "Role", skills: [], openings: 1 }] })).toBe(false);
    expect(bad({ roles: [{ title: "Role", skills: ["x"], openings: 11 }] })).toBe(false);
    expect(bad({ name: "x" })).toBe(false);
    expect(teamActionSchema.safeParse({ action: "accept", requestId: "nope" }).success).toBe(false);
  });
});

describe("teams", () => {
  it("makes the creator the lead and requires a profile", async () => {
    const { lead, id } = await setup();
    const view = await getTeamView(db, lead.id, id);
    expect(view).toMatchObject({ isLead: true, isMember: true });
    expect(view.members[0]).toMatchObject({ lead: true, roleTitle: "Team lead" });
    const noProfile = await member("No profile", { profile: false });
    expect((await failure(createTeam(db, noProfile, teamValues()))).code).toBe("profile_required");
  });

  it("enforces request rules: profile, no duplicates, members can't request", async () => {
    const { lead, id, roleId } = await setup();
    const a = await member("Applicant");
    await requestToJoin(db, a.id, id, { roleId, message: "hi" });
    expect((await failure(requestToJoin(db, a.id, id, { roleId }))).code).toBe("already_requested");
    expect((await failure(requestToJoin(db, lead.id, id, { roleId }))).code).toBe("already_member");
    const noProfile = await member("No profile", { profile: false });
    expect((await failure(requestToJoin(db, noProfile.id, id, { roleId }))).code).toBe("profile_required");
    expect((await failure(requestToJoin(db, a.id, id, { roleId: "00000000-0000-4000-8000-000000000000" }))).status).toBe(400);
    expect((await myRequests(db, a.id))[0]).toMatchObject({ status: "pending", roleTitle: "Test Role" });
  });

  it("accepts into the role, decrements openings, and only the lead can decide", async () => {
    const { lead, id, roleId } = await setup();
    const a = await member("Applicant");
    await requestToJoin(db, a.id, id, { roleId });
    const [req] = await db.collection("teamRequests").find().toArray();
    expect((await failure(decideRequest(client, db, a.id, id, String(req._id), true))).status).toBe(403);
    expect(await decideRequest(client, db, lead.id, id, String(req._id), true)).toBe("accepted");
    const team = await db.collection("teams").findOne({ _id: new ObjectId(id) });
    expect(team.roles[0].openings).toBe(0);
    expect(team.memberIds).toContain(a.id);
    expect((await failure(decideRequest(client, db, lead.id, id, String(req._id), true))).code).toBe("already_decided");
    // The role is now full: new requests are refused and the team leaves Discover.
    const b = await member("Late");
    expect((await failure(requestToJoin(db, b.id, id, { roleId }))).code).toBe("role_full");
    expect(await discoverTeams(db, b.id)).toEqual([]);
  });

  it("never overfills a role under concurrent accepts", async () => {
    const { lead, id, roleId } = await setup();
    const applicants = await Promise.all([1, 2, 3, 4, 5].map((n) => member(`Applicant ${n}`)));
    for (const a of applicants) await requestToJoin(db, a.id, id, { roleId });
    const reqs = await db.collection("teamRequests").find().toArray();
    const results = await Promise.allSettled(reqs.map((r) => decideRequest(client, db, lead.id, id, String(r._id), true)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const team = await db.collection("teams").findOne({ _id: new ObjectId(id) });
    expect(team.members).toHaveLength(2);
    expect(team.roles[0].openings).toBe(0);
    expect(await db.collection("teamRequests").countDocuments({ status: "accepted" })).toBe(1);
  });

  it("supports decline, withdraw, leave, remove, and close declines pending", async () => {
    const { lead, id, roleId } = await setup({ roles: [{ title: "Role", skills: ["x"], openings: 3, contribution: "" }] });
    const [a, b, c] = await Promise.all([member("A"), member("B"), member("C")]);
    await requestToJoin(db, a.id, id, { roleId });
    await requestToJoin(db, b.id, id, { roleId });
    await requestToJoin(db, c.id, id, { roleId });
    const byUser = async (u) => String((await db.collection("teamRequests").findOne({ userId: u.id, status: "pending" }))._id);
    expect(await decideRequest(client, db, lead.id, id, await byUser(a), false)).toBe("declined");
    await withdrawJoinRequest(db, b.id, id);
    expect((await failure(withdrawJoinRequest(db, b.id, id))).status).toBe(409);
    await decideRequest(client, db, lead.id, id, await byUser(c), true);
    await leaveTeam(db, c.id, id);
    expect((await getTeamView(db, lead.id, id)).members).toHaveLength(1);
    expect((await failure(leaveTeam(db, lead.id, id))).code).toBe("lead_cannot_leave");
    expect((await failure(removeMember(db, c.id, id, lead.id))).status).toBe(403);

    await requestToJoin(db, a.id, id, { roleId });
    await setTeamStatus(db, lead.id, id, "close");
    expect(await db.collection("teamRequests").countDocuments({ status: "pending" })).toBe(0);
    expect((await failure(requestToJoin(db, b.id, id, { roleId }))).code).toBe("not_recruiting");
  });

  it("lets only the lead edit, with a version check, keeping role ids", async () => {
    const { lead, id, roleId } = await setup();
    const other = await member("Other");
    const values = teamValues({ name: "Renamed Team" });
    values.roles[0].id = roleId;
    expect((await failure(updateTeam(db, other.id, id, 1, values))).status).toBe(403);
    await updateTeam(db, lead.id, id, 1, values);
    expect((await failure(updateTeam(db, lead.id, id, 1, values))).code).toBe("stale");
    const team = await db.collection("teams").findOne({ _id: new ObjectId(id) });
    expect(team).toMatchObject({ name: "Renamed Team", version: 2 });
    expect(team.roles[0].id).toBe(roleId);
  });

  it("filters Discover by text, type, skill and work mode, and lists my teams", async () => {
    const lead = await member("Lead");
    await createTeam(db, lead, teamValues({ name: "Alpha Robotics", type: "hackathon", workMode: "onsite" }));
    await createTeam(db, lead, teamValues({ name: "Beta Books", roles: [{ title: "Designer", skills: ["Figma"], openings: 2, contribution: "" }] }));
    const viewer = await member("Viewer");
    const names = async (f) => (await discoverTeams(db, viewer.id, f)).map((t) => t.name).sort();
    expect(await names({})).toEqual(["Alpha Robotics", "Beta Books"]);
    expect(await names({ q: "robot" })).toEqual(["Alpha Robotics"]);
    expect(await names({ q: "design" })).toEqual(["Beta Books"]);
    expect(await names({ type: "hackathon" })).toEqual(["Alpha Robotics"]);
    expect(await names({ skill: "figma" })).toEqual(["Beta Books"]);
    expect(await names({ workMode: "remote" })).toEqual(["Beta Books"]);
    expect(await names({ q: ".*" })).toEqual([]);
    expect((await myTeams(db, lead.id)).every((t) => t.isLead)).toBe(true);
  });
});
