// Hackathon E2E (F22): organizer → team registration → approval → round → submission → judge
// scores → results. Score/role tampering is attempted at each step. Ids that the API doesn't
// return (rounds, criteria, registrations, submissions) are read from the isolated DB.
import { test, expect } from "../fixtures.js";
import { completeProfile, teamValues } from "../helpers/data.js";
import { findOne, oid, closeDb } from "../helpers/db.js";
import { uid } from "../helpers/env.js";

const DAY = 86_400_000;
const H = 3_600_000;

function hackathon(over = {}) {
  const now = Date.now();
  return {
    title: uid("Hack"),
    summary: "A test-only hackathon created by the E2E suite.",
    description: "",
    location: "Online",
    mode: "online",
    teamSize: { min: 1, max: 4 },
    registrationClosesAt: new Date(now + 1 * DAY).toISOString(),
    startsAt: new Date(now + 1 * DAY + H).toISOString(),
    endsAt: new Date(now + 5 * DAY).toISOString(),
    criteria: [{ name: "Innovation", max: 10 }],
    rounds: [{ name: "Prototype", brief: "", dueAt: new Date(now + 3 * DAY).toISOString() }],
    ...over,
  };
}

test.describe.serial("hackathon journey", () => {
  const values = hackathon();
  let hid;
  let teamId;
  let roundId;
  let criterionId;
  let registrationId;
  let submissionId;

  test.afterAll(async () => closeDb());

  test("students can't create hackathons", async ({ api }) => {
    expect((await (await api.as("studentA")).post("/api/organizer/hackathons", { values: hackathon() })).status).toBe(403);
  });

  test("organizer creates and publishes; students discover it @smoke", async ({ api, pageAs }) => {
    const o = await api.as("organizer");
    const c = await o.post("/api/organizer/hackathons", { values });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    hid = c.json.id;
    expect((await o.post(`/api/organizer/hackathons/${hid}`, { action: "publish" })).status).toBe(200);
    const h = await findOne("hackathons", { _id: oid(hid) });
    roundId = h.rounds[0].id;
    criterionId = h.criteria[0].id;
    const page = await pageAs("studentB");
    await page.goto("/hackathons");
    await expect(page.getByText(values.title).first()).toBeVisible();
  });

  test("a team lead registers the team; duplicates are refused", async ({ api }) => {
    const b = await api.as("studentB");
    await completeProfile(b, { name: "E2E Student B" });
    const t = await b.post("/api/teams", { values: teamValues() });
    expect(t.status, JSON.stringify(t.json)).toBe(201);
    teamId = t.json.id;
    const r = await b.post(`/api/hackathons/${hid}`, { action: "register", teamId });
    expect([200, 201]).toContain(r.status);
    expect((await b.post(`/api/hackathons/${hid}`, { action: "register", teamId })).status).toBeGreaterThanOrEqual(400);
    const reg = await findOne("hackathonRegistrations", { teamId: { $in: [teamId, oid(teamId)] } });
    registrationId = String(reg._id);
  });

  test("someone who isn't the lead can't register another person's team", async ({ api }) => {
    const r = await (await api.as("studentC")).post(`/api/hackathons/${hid}`, { action: "register", teamId });
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
  });

  test("only the organizer approves; judging needs a judge", async ({ api, fx }) => {
    expect((await (await api.as("studentB")).post(`/api/organizer/hackathons/${hid}`, { action: "approve", registrationId })).status).toBe(403);
    const o = await api.as("organizer");
    expect((await o.post(`/api/organizer/hackathons/${hid}`, { action: "approve", registrationId })).status).toBe(200);
    expect((await o.post(`/api/organizer/hackathons/${hid}`, { action: "round", roundId, to: "open" })).status).toBe(200);
    const early = await o.post(`/api/organizer/hackathons/${hid}`, { action: "round", roundId, to: "judging" });
    expect(early.status).toBe(409);
    expect((await o.post(`/api/organizer/hackathons/${hid}`, { action: "addJudge", email: fx.users.studentC.email })).status).toBe(200);
  });

  test("the team submits links while the round is open", async ({ api }) => {
    const b = await api.as("studentB");
    const bad = await b.post(`/api/hackathons/${hid}`, { action: "submit", roundId, demoLink: "http://insecure.example.test", deckLink: "https://deck.example.test" });
    expect(bad.status).toBe(400);
    const s = await b.post(`/api/hackathons/${hid}`, { action: "submit", roundId, demoLink: "https://demo.example.test", deckLink: "https://deck.example.test", notes: "E2E" });
    expect([200, 201]).toContain(s.status);
    const sub = await findOne("hackathonSubmissions", { roundId });
    submissionId = String(sub._id);
  });

  test("judging: only the assigned judge scores, within the criterion max", async ({ api }) => {
    const o = await api.as("organizer");
    expect((await o.post(`/api/organizer/hackathons/${hid}`, { action: "round", roundId, to: "judging" })).status).toBe(200);
    const notJudge = await (await api.as("studentA")).post("/api/judge/evaluations", { submissionId, scores: { [criterionId]: 5 }, feedback: "", submit: true });
    expect(notJudge.status).toBe(403);
    const judge = await api.as("studentC");
    const over = await judge.post("/api/judge/evaluations", { submissionId, scores: { [criterionId]: 11 }, feedback: "", submit: true });
    expect(over.status).toBeGreaterThanOrEqual(400);
    const ok = await judge.post("/api/judge/evaluations", { submissionId, scores: { [criterionId]: 8 }, feedback: "Good prototype", submit: true });
    expect(ok.status, JSON.stringify(ok.json)).toBe(200);
  });

  test("results publish only by the organizer; the team sees its score", async ({ api, pageAs }) => {
    expect((await (await api.as("studentB")).post(`/api/organizer/hackathons/${hid}`, { action: "publishResults", roundId })).status).toBe(403);
    const r = await (await api.as("organizer")).post(`/api/organizer/hackathons/${hid}`, { action: "publishResults", roundId });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    const page = await pageAs("studentB");
    await page.goto("/hackathons/my");
    await expect(page.getByText(values.title).first()).toBeVisible();
    await expect(page.locator("main")).toContainText("8");
  });
});
