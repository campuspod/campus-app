// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  assignJudge,
  computeResults,
  createHackathon,
  decideRegistration,
  discoverHackathons,
  judgeAssignments,
  moveRound,
  myHackathons,
  organizerDashboard,
  previewResults,
  publishResults,
  registerTeam,
  saveEvaluation,
  setHackathonStatus,
  submitRound,
} from "@/lib/server/hackathons";
import { setRole } from "@/lib/server/roles";
import { hackathonCreateSchema } from "@/lib/server/schemas";

let replSet;
let client;
let db;
const COLLECTIONS = ["user", "teams", "hackathons", "hackathonRegistrations", "hackathonEntrants", "hackathonSubmissions", "evaluations", "auditLog"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("hackathon-tests");
  for (const c of COLLECTIONS) await db.createCollection(c);
  await db.collection("hackathonRegistrations").createIndex({ hackathonId: 1, teamId: 1 }, { unique: true });
  await db.collection("hackathonEntrants").createIndex({ hackathonId: 1, userId: 1 }, { unique: true });
  await db.collection("hackathonSubmissions").createIndex({ roundId: 1, registrationId: 1 }, { unique: true });
  await db.collection("evaluations").createIndex({ roundId: 1, registrationId: 1, judgeId: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLLECTIONS) await db.collection(c).deleteMany({});
});

async function person(name, roles = ["student"]) {
  const email = `${new ObjectId()}@test.invalid`;
  const { insertedId } = await db.collection("user").insertOne({ name, email, roles });
  return { id: String(insertedId), email, roles };
}

async function team(lead, members = []) {
  const memberIds = [lead.id, ...members.map((m) => m.id)];
  const { insertedId } = await db.collection("teams").insertOne({ name: `${lead.id.slice(-4)} team`, leadId: lead.id, memberIds, status: "recruiting" });
  return String(insertedId);
}

const day = 86400000;
const at = (days) => new Date(Date.now() + days * day).toISOString();

function values(extra = {}) {
  return hackathonCreateSchema.parse({
    values: {
      title: "Test Hackathon",
      summary: "A hackathon used only by tests.",
      location: "Test venue",
      mode: "online",
      teamSize: { min: 1, max: 3 },
      registrationClosesAt: at(1),
      startsAt: at(2),
      endsAt: at(10),
      criteria: [
        { name: "Idea", max: 40 },
        { name: "Build", max: 60 },
      ],
      rounds: [
        { name: "Round one", dueAt: at(5) },
        { name: "Round two", dueAt: at(9) },
      ],
      ...extra,
    },
  }).values;
}

async function failure(promise) {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("expected an error");
}

async function published(organizer, extra) {
  const id = await createHackathon(db, organizer, values(extra));
  await setHackathonStatus(db, organizer, id, "publish");
  const h = await db.collection("hackathons").findOne({ _id: new ObjectId(id) });
  return { id, roundIds: h.rounds.map((r) => r.id), criteria: h.criteria };
}

describe("roles and creation", () => {
  it("grants organizer by email with an audit entry; only organizers can create", async () => {
    const admin = await person("Admin", ["admin"]);
    const student = await person("Student");
    expect((await failure(createHackathon(db, student, values()))).status).toBe(403);
    await setRole(db, { email: student.email, role: "organizer", grant: true, actorId: admin.id });
    const promoted = { ...student, roles: ["student", "organizer"] };
    expect(await createHackathon(db, promoted, values())).toMatch(/^[a-f0-9]{24}$/);
    expect(await db.collection("auditLog").countDocuments({ action: "role.grant" })).toBe(1);
    expect((await failure(setRole(db, { email: "nobody@test.invalid", role: "organizer", grant: true, actorId: admin.id }))).status).toBe(404);
  });

  it("validates date order and round windows", () => {
    const bad = (extra) => hackathonCreateSchema.safeParse({ values: { ...values(), ...extra, registrationClosesAt: extra.registrationClosesAt ?? at(1), startsAt: extra.startsAt ?? at(2), endsAt: extra.endsAt ?? at(10) } }).success;
    expect(bad({ endsAt: at(1) })).toBe(false);
    expect(bad({ registrationClosesAt: at(3) })).toBe(false);
    expect(bad({ rounds: [{ name: "Late", dueAt: at(20) }] })).toBe(false);
    expect(bad({ rounds: [{ name: "B", dueAt: at(6) }, { name: "A", dueAt: at(5) }] })).toBe(false);
    expect(bad({ teamSize: { min: 4, max: 2 } })).toBe(false);
  });

  it("only the hackathon's organizer (or an admin) can manage it", async () => {
    const org = await person("Org", ["organizer"]);
    const other = await person("Other org", ["organizer"]);
    const admin = await person("Admin", ["admin"]);
    const { id } = await published(org);
    expect((await failure(organizerDashboard(db, other, id))).status).toBe(403);
    expect((await organizerDashboard(db, admin, id)).title).toBe("Test Hackathon");
    expect((await discoverHackathons(db, {})).map((h) => h.id)).toEqual([id]);
  });
});

describe("registration", () => {
  it("requires the team lead and a fitting team size, and one team per member", async () => {
    const org = await person("Org", ["organizer"]);
    const { id } = await published(org, { teamSize: { min: 2, max: 3 } });
    const [a, b, c] = await Promise.all([person("A"), person("B"), person("C")]);
    const solo = await team(a);
    expect((await failure(registerTeam(client, db, a, id, solo))).code).toBe("team_size");
    const t1 = await team(a, [b]);
    expect((await failure(registerTeam(client, db, b, id, t1))).status).toBe(403);
    const t2 = await team(c, [b]);
    const results = await Promise.allSettled([registerTeam(client, db, a, id, t1), registerTeam(client, db, c, id, t2)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.collection("hackathonEntrants").countDocuments({ userId: b.id })).toBe(1);
  });

  it("rejecting releases members so they can join another team", async () => {
    const org = await person("Org", ["organizer"]);
    const { id } = await published(org);
    const [a, b] = await Promise.all([person("A"), person("B")]);
    const t1 = await team(a);
    const regId = await registerTeam(client, db, a, id, t1);
    await decideRegistration(client, db, org, id, regId, false);
    expect(await db.collection("hackathonEntrants").countDocuments()).toBe(0);
    const t2 = await team(b, [a]);
    await registerTeam(client, db, b, id, t2);
    expect((await failure(decideRegistration(client, db, org, id, regId, true))).code).toBe("already_decided");
  });
});

describe("full workflow: submit → judge → publish → results", () => {
  it("runs end to end with all permission checks", async () => {
    const org = await person("Org", ["organizer"]);
    const [judge1, judge2, outsider] = await Promise.all([person("Judge 1"), person("Judge 2"), person("Outsider")]);
    const [a, b, c] = await Promise.all([person("A"), person("B"), person("C")]);
    const { id, roundIds, criteria } = await published(org);
    const [idea, build] = criteria.map((x) => x.id);

    const regA = await registerTeam(client, db, a, id, await team(a));
    const regB = await registerTeam(client, db, b, id, await team(b, [c]));
    // Pending teams can't submit.
    await moveRound(db, org, id, roundIds[0], "open");
    expect((await failure(submitRound(db, a, id, { roundId: roundIds[0], demoLink: "https://example.org/a" }))).status).toBe(403);
    await decideRegistration(client, db, org, id, regA, true);
    await decideRegistration(client, db, org, id, regB, true);

    await submitRound(db, a, id, { roundId: roundIds[0], demoLink: "https://example.org/a" });
    await submitRound(db, c, id, { roundId: roundIds[0], deckLink: "https://example.org/b" }); // any member can submit
    await submitRound(db, c, id, { roundId: roundIds[0], demoLink: "https://example.org/b2" }); // resubmit replaces
    expect(await db.collection("hackathonSubmissions").countDocuments()).toBe(2);
    expect((await failure(submitRound(db, outsider, id, { roundId: roundIds[0], demoLink: "https://example.org/x" }))).status).toBe(403);
    expect((await failure(submitRound(db, a, id, { roundId: roundIds[1], demoLink: "https://example.org/x" }))).code).toBe("round_closed");

    // Judging needs judges; team members can't judge.
    expect((await failure(moveRound(db, org, id, roundIds[0], "judging"))).code).toBe("no_judges");
    expect((await failure(assignJudge(db, org, id, a.email))).code).toBe("conflict_of_interest");
    await assignJudge(db, org, id, judge1.email);
    await assignJudge(db, org, id, judge2.email);
    await moveRound(db, org, id, roundIds[0], "judging");
    expect((await failure(submitRound(db, a, id, { roundId: roundIds[0], demoLink: "https://example.org/late" }))).code).toBe("round_closed");

    const assigned = await judgeAssignments(db, judge1.id);
    expect(assigned).toHaveLength(2);
    expect(await judgeAssignments(db, outsider.id)).toEqual([]);
    const subFor = (name) => assigned.find((s) => s.teamName === name).submissionId;
    const teamAName = (await db.collection("hackathonRegistrations").findOne({ _id: new ObjectId(regA) })).teamName;
    const teamBName = (await db.collection("hackathonRegistrations").findOne({ _id: new ObjectId(regB) })).teamName;

    expect((await failure(saveEvaluation(db, outsider.id, { submissionId: subFor(teamAName), scores: { [idea]: 1, [build]: 1 }, submit: true }))).status).toBe(403);
    expect((await failure(saveEvaluation(db, judge1.id, { submissionId: subFor(teamAName), scores: { [idea]: 41, [build]: 1 }, submit: false }))).status).toBe(400);
    expect((await failure(saveEvaluation(db, judge1.id, { submissionId: subFor(teamAName), scores: { [idea]: 30 }, submit: true }))).status).toBe(400);

    await saveEvaluation(db, judge1.id, { submissionId: subFor(teamAName), scores: { [idea]: 30 }, feedback: "draft", submit: false });
    await saveEvaluation(db, judge1.id, { submissionId: subFor(teamAName), scores: { [idea]: 30, [build]: 50 }, feedback: "Strong", submit: true });
    expect((await failure(saveEvaluation(db, judge1.id, { submissionId: subFor(teamAName), scores: { [idea]: 1, [build]: 1 }, submit: true }))).code).toBe("locked");
    await saveEvaluation(db, judge1.id, { submissionId: subFor(teamBName), scores: { [idea]: 20, [build]: 40 }, submit: true });
    await saveEvaluation(db, judge2.id, { submissionId: subFor(teamAName), scores: { [idea]: 20, [build]: 40 }, submit: true });

    // 3 of 4 → publish blocked.
    expect((await previewResults(db, org, id, roundIds[0])).submitted).toBe(3);
    expect((await failure(publishResults(client, db, org, id, roundIds[0]))).code).toBe("incomplete");
    await saveEvaluation(db, judge2.id, { submissionId: subFor(teamBName), scores: { [idea]: 30, [build]: 50 }, feedback: "Nice", submit: true });

    await publishResults(client, db, org, id, roundIds[0]);
    const [mineA] = await myHackathons(db, a.id);
    expect(mineA.scores.standings.map((s) => [s.teamName, s.total, s.rank])).toEqual(
      [teamAName, teamBName].sort().map((n) => [n, 70, 1]),
    ); // both average 70 → tied at rank 1
    expect(mineA.scores.mine).toEqual({ [idea]: 25, [build]: 45 });
    expect(mineA.scores.feedback).toEqual(["Strong"]);
    expect(JSON.stringify(mineA.scores)).not.toContain(judge1.id);
    expect(await db.collection("auditLog").countDocuments({ action: "hackathon.publishResults" })).toBe(1);
  });

  it("ranks by average total and shares ranks on ties", () => {
    const criteria = [{ id: "x", max: 10 }];
    const regs = ["A", "B", "C"].map((n, i) => ({ _id: `r${i}`, teamName: n }));
    const evals = [
      { registrationId: "r0", scores: { x: 9 } },
      { registrationId: "r1", scores: { x: 9 } },
      { registrationId: "r2", scores: { x: 5 } },
    ];
    expect(computeResults(criteria, regs, evals).map((r) => r.rank)).toEqual([1, 1, 3]);
  });
});
