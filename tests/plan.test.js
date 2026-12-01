// F25 study plan. Pure planner + server flows on a throwaway in-memory replica set.
// Test-only fixtures: quiz/problem documents are placeholders, not content.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { buildPlan, candidates, deadlineCheck, goalSkills, priorityOf, selectTasks, weekView } from "@/lib/shared/planner";
import { getPlanPage, replan, saveSettings, setTaskDone, stopPlanning } from "@/lib/server/plan";
import { skillOverview } from "@/lib/server/mastery";
import { planActionSchema } from "@/lib/server/schemas";
import { featureForApi, featureForPage } from "@/lib/shared/features";

const DAY = 86_400_000;
// 2026-11-02 is a Monday; 06:00Z = 11:30 IST.
const MON = new Date("2026-11-02T06:00:00Z");
const at = (d) => new Date(MON.getTime() + d * DAY);
const SETTINGS = { goal: { template: "software-engineer", track: "internship" }, dailyMinutes: 60, days: [1, 2, 3, 4, 5], deadline: null, languages: [] };

describe("planner", () => {
  it("uses the kit priority formula", () => {
    expect(priorityOf({ due: true, gap: 0.5 })).toBe(5.5);
    expect(priorityOf({ gap: 0.75, remediation: true, coverage: true })).toBe(5.25);
  });

  it("AC-01: same settings, different evidence → different tasks", () => {
    const novice = buildPlan({ settings: SETTINGS, skills: [], schedules: [], now: MON });
    const strong = buildPlan({
      settings: SETTINGS,
      skills: [
        { key: "data-structures", status: "demonstrated", p: 0.95, mistakes: {} },
        { key: "algorithms", status: "emerging", p: 0.3, mistakes: { wrong_answer: 3 } },
      ],
      schedules: [{ item: "dsa:abc", skill: "algorithms", due: at(-1), lastCorrect: false }],
      now: MON,
    });
    const ids = (p) => p.tasks.map((t) => t.id).join(",");
    expect(ids(novice)).not.toBe(ids(strong));
    expect(strong.tasks.some((t) => t.id.endsWith("data-structures"))).toBe(false);
    expect(strong.tasks[0].kind).toBe("revision");
    expect(strong.tasks.find((t) => t.id === "practice:algorithms").reason).toMatch(/Emerging/);
  });

  it("never exceeds the budget and is deterministic", () => {
    for (const budget of [15, 30, 45, 60, 120, 240]) {
      const s = { ...SETTINGS, dailyMinutes: budget };
      const p = buildPlan({ settings: s, skills: [], schedules: [{ item: "quiz:a:b", skill: "oop", due: at(-1) }], now: MON });
      expect(p.tasks.reduce((n, t) => n + t.minutes, 0)).toBeLessThanOrEqual(budget);
      expect(buildPlan({ settings: s, skills: [], schedules: [{ item: "quiz:a:b", skill: "oop", due: at(-1) }], now: MON })).toEqual(p);
    }
  });

  it("keeps finished tasks on replan and counts them against the budget", () => {
    const cands = candidates({ goal: SETTINGS.goal, skills: [], schedules: [], now: MON });
    const keep = [{ ...cands[0], doneAt: MON }];
    const chosen = selectTasks(cands, 60, keep);
    expect(chosen[0].id).toBe(keep[0].id);
    expect(chosen.reduce((n, t) => n + t.minutes, 0)).toBeLessThanOrEqual(60);
  });

  it("rest days plan nothing", () => {
    const sunday = at(-1);
    expect(buildPlan({ settings: SETTINGS, skills: [], schedules: [], now: sunday })).toMatchObject({ restDay: true, tasks: [] });
  });

  it("deadline check warns when time is short", () => {
    const tight = deadlineCheck({ settings: { ...SETTINGS, dailyMinutes: 15, deadline: at(1) }, skills: [], now: MON });
    expect(tight.feasible).toBe(false);
    expect(tight.requiredOnlyMin).toBeLessThan(tight.neededMin);
    const roomy = deadlineCheck({ settings: { ...SETTINGS, dailyMinutes: 240, deadline: at(60) }, skills: [], now: MON });
    expect(roomy.feasible).toBe(true);
    expect(deadlineCheck({ settings: SETTINGS, skills: [], now: MON })).toBeNull();
  });

  it("week view marks rest days and due reviews", () => {
    const w = weekView(SETTINGS, [{ item: "x", due: at(-3) }, { item: "y", due: at(2) }], MON);
    expect(w.map((d) => d.weekday)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(w[0].reviews).toBe(1);
    expect(w[2].reviews).toBe(1);
    expect(w[5].available).toBe(false);
  });

  it("goal skills come from the role template", () => {
    expect(goalSkills(SETTINGS.goal).map((g) => g.key)).toContain("data-structures");
    expect(goalSkills({ template: "nope", track: "job" })).toEqual([]);
  });

  it("schema needs explicit consent and allowlisted values; flags own the routes", () => {
    const ok = { action: "settings", values: { ...SETTINGS, deadline: "2026-12-20", consent: true } };
    expect(planActionSchema.safeParse(ok).success).toBe(true);
    expect(planActionSchema.safeParse({ ...ok, values: { ...ok.values, consent: false } }).success).toBe(false);
    expect(planActionSchema.safeParse({ ...ok, values: { ...ok.values, dailyMinutes: 500 } }).success).toBe(false);
    expect(planActionSchema.safeParse({ ...ok, values: { ...ok.values, languages: ["cobol"] } }).success).toBe(false);
    expect(planActionSchema.safeParse({ action: "done", taskId: "x", done: true }).success).toBe(false);
    expect(featureForPage("/plan")).toBe("plan");
    expect(featureForApi("/api/plan")).toBe("plan");
  });
});

let replSet;
let client;
let db;
const COLS = ["quizzes", "quizAttempts", "dsaProblems", "dsaSubmissions", "learningProgress", "recallAttempts", "studyPlans", "dailyPlans"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("plan-tests");
  for (const c of COLS) await db.createCollection(c);
  await db.collection("studyPlans").createIndex({ userId: 1 }, { unique: true });
  await db.collection("dailyPlans").createIndex({ userId: 1, day: 1, version: 1 }, { unique: true });
});
afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

describe("server", () => {
  it("builds nothing without consent", async () => {
    const r = await getPlanPage(db, "s1", MON);
    expect(r).toMatchObject({ settings: null, plan: null });
    await expect(replan(db, "s1", MON)).rejects.toMatchObject({ status: 409, code: "no_consent" });
  });

  it("generates once per day, versions replans, keeps done tasks, and done never changes mastery", async () => {
    await saveSettings(db, "s1", SETTINGS, MON);
    const first = await getPlanPage(db, "s1", MON);
    expect(first.plan.version).toBe(1);
    expect((await getPlanPage(db, "s1", MON)).plan.version).toBe(1);
    const t = first.plan.tasks[0];
    const before = await skillOverview(db, "s1");
    await setTaskDone(db, "s1", { taskId: t.id, done: true }, MON);
    expect(await skillOverview(db, "s1")).toEqual(before);
    const r = await replan(db, "s1", MON);
    expect(r.plan.version).toBe(2);
    expect(r.plan.tasks[0]).toMatchObject({ id: t.id });
    expect(r.plan.tasks[0].doneAt).not.toBeNull();
    expect(await db.collection("dailyPlans").countDocuments({ userId: "s1" })).toBe(2);
    await expect(setTaskDone(db, "s1", { taskId: "learn:nope", done: true }, MON)).rejects.toMatchObject({ status: 404 });
  });

  it("AC-05: missed day carries undone work into the next study day", async () => {
    await saveSettings(db, "s1", SETTINGS, MON);
    const mon = await getPlanPage(db, "s1", MON);
    await setTaskDone(db, "s1", { taskId: mon.plan.tasks[0].id, done: true }, MON);
    const wed = await getPlanPage(db, "s1", at(2));
    const undone = new Set(mon.plan.tasks.slice(1).map((t) => t.id));
    const carried = wed.plan.tasks.filter((t) => t.carried).map((t) => t.id);
    expect(carried.length).toBeGreaterThan(0);
    expect(carried.every((id) => undone.has(id))).toBe(true);
    expect(wed.plan.tasks.reduce((n, t) => n + t.minutes, 0)).toBeLessThanOrEqual(60);
  });

  it("evidence changes the plan: a due DSA review appears after a wrong submit", async () => {
    await saveSettings(db, "s1", SETTINGS, MON);
    const pid = new ObjectId();
    await db.collection("dsaProblems").insertOne({ _id: pid, title: "Test problem", topic: "Graphs", status: "published" });
    await db.collection("dsaSubmissions").insertOne({ problemId: pid, userId: "s1", kind: "submit", verdict: "wrong_answer", createdAt: MON });
    const r = await replan(db, "s1", at(1));
    expect(r.plan.tasks.some((t) => t.id === `rev:dsa:${pid}`)).toBe(true);
  });

  it("stop planning deletes only this student's plan data", async () => {
    await saveSettings(db, "s1", SETTINGS, MON);
    await saveSettings(db, "s2", SETTINGS, MON);
    await getPlanPage(db, "s1", MON);
    await stopPlanning(db, "s1");
    expect(await db.collection("studyPlans").countDocuments({ userId: "s1" })).toBe(0);
    expect(await db.collection("dailyPlans").countDocuments({ userId: "s1" })).toBe(0);
    expect(await db.collection("studyPlans").countDocuments({ userId: "s2" })).toBe(1);
  });

  it("rejects a past target date and unknown templates", async () => {
    await expect(saveSettings(db, "s1", { ...SETTINGS, deadline: at(-3) }, MON)).rejects.toMatchObject({ status: 400 });
    await expect(saveSettings(db, "s1", { ...SETTINGS, goal: { template: "nope", track: "job" } }, MON)).rejects.toMatchObject({ status: 400 });
  });
});
