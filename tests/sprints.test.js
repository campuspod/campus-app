// 7-day Placement Sprint. Throwaway in-memory MongoDB; every quiz, problem,
// analysis, attempt and profile below is test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
  dayKey,
  endSprint,
  loadContent,
  loadSprint,
  nextAction,
  pickTasks,
  recordLocalPractice,
  saveEvidence,
  setOnProfile,
  sprintSetupData,
  startSprint,
  taskAction,
  todayCard,
} from "@/lib/server/sprints";
import { sprintActionSchema } from "@/lib/server/schemas";
import { bulletDraft } from "@/lib/shared/sprint-config";

let server;
let client;
let db;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("sprint-tests");
  await db.collection("learningSprints").createIndex({ userId: 1 }, { unique: true, partialFilterExpression: { open: true } });
  await db.collection("sprintOutcomes").createIndex({ sprintId: 1, type: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

const COLS = ["learningSprints", "sprintOutcomes", "quizzes", "quizAttempts", "dsaProblems", "dsaSubmissions", "learningAnalyses", "profiles"];
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

// Fixed clock: 10:00 IST on a Monday.
const T0 = new Date("2026-03-02T04:30:00Z");
const later = (days, hours = 0) => new Date(T0.getTime() + days * 86400000 + hours * 3600000);

async function quiz(topic, extra = {}) {
  const { insertedId } = await db.collection("quizzes").insertOne({
    title: `Test ${topic} quiz`,
    topic,
    tags: [],
    kind: "daily",
    durationMin: 5,
    status: "published",
    opensAt: new Date(T0.getTime() - 86400000),
    closesAt: new Date(T0.getTime() + 30 * 86400000),
    questions: [{ id: "q1" }, { id: "q2" }, { id: "q3" }, { id: "q4" }, { id: "q5" }],
    ...extra,
  });
  return String(insertedId);
}
async function problem(topic, difficulty = "easy", extra = {}) {
  const { insertedId } = await db.collection("dsaProblems").insertOne({ title: `Test ${topic} ${difficulty}`, topic, tags: [], difficulty, status: "published", createdAt: new Date(), ...extra });
  return String(insertedId);
}
async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}
const sprintDoc = (userId) => db.collection("learningSprints").findOne({ userId });

describe("setup", () => {
  it("starts without a résumé from the role template, with a visible source and a Day 7 deliverable", async () => {
    const javaQuiz = await quiz("Java");
    const r = await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    expect(r.created).toBe(true);
    const { active } = await loadSprint(db, "u1", T0);
    expect(active.source.kind).toBe("template");
    expect(active.source.label).toContain("Backend Developer · Internship");
    expect(active.skills.map((s) => s.key)).toEqual(["java", "rest", "testing", "sql", "data-structures", "oop", "git"]);
    expect(active.skills.every((s) => s.status === "unchecked")).toBe(true);
    // First task opens directly: Day 1, the published Java quiz.
    expect(r.first).toBe(active.next.id);
    expect(active.next).toMatchObject({ day: 1, kind: "quiz", href: `/quizzes/${javaQuiz}` });
    expect(active.next.reason).toContain("role template");
    // 10-minute budget never picks DSA; deliverable is last.
    expect(active.tasks.some((t) => t.kind === "dsa")).toBe(false);
    expect(active.tasks.at(-1)).toMatchObject({ day: 7, kind: "deliverable" });
    expect(new Set(active.tasks.filter((t) => t.kind !== "deliverable").map((t) => t.day))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  });

  it("shows the missing-content state and uses a curated task when nothing published fits", async () => {
    await startSprint(db, "u1", { roleKey: "python-data-analyst-intern", budget: 10 }, T0);
    const { active } = await loadSprint(db, "u1", T0);
    const day1 = active.tasks.filter((t) => t.day === 1);
    expect(day1).toHaveLength(1);
    expect(day1[0].kind).toBe("curated");
    expect(day1[0].missingNote).toMatch(/No published quiz or DSA problem fits Python in 10 minutes/);
    expect(day1[0].steps.length).toBeGreaterThan(1);
  });

  it("uses an existing analysis to order skills and turns 'I already know this' into a Show-it task", async () => {
    const { insertedId } = await db.collection("learningAnalyses").insertOne({
      userId: "u1",
      status: "completed",
      target: { role: "Backend Developer", opportunity: "internship" },
      createdAt: T0,
      skills: [
        { key: "java", level: "required", status: "evidenced" },
        { key: "sql", level: "required", status: "not_found" },
        { key: "testing", level: "required", status: "needs_evidence" },
        { key: "git", level: "preferred", status: "not_found" },
      ],
    });
    const setup = await sprintSetupData(db, "u1");
    expect(setup[0].findings.sql).toBe("not_found");
    expect(await sprintSetupData(db, "u2")).toEqual([]); // owner only
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 20, analysisId: String(insertedId), knows: ["git"] }, T0);
    const { active } = await loadSprint(db, "u1", T0);
    expect(active.source.kind).toBe("analysis");
    // not_found required → not_found preferred → needs_evidence → unchecked → evidenced last
    expect(active.skills.map((s) => s.key)).toEqual(["sql", "git", "testing", "rest", "data-structures", "oop", "java"]);
    const gitDay = active.tasks.filter((t) => t.skill === "git");
    expect(gitDay).toHaveLength(1);
    expect(gitDay[0]).toMatchObject({ kind: "show", title: "Show your Git" });
    expect(active.tasks.find((t) => t.skill === "sql").reason).toMatch(/doesn't show SQL/);
    // Another student's analysis can't be used.
    expect((await failure(startSprint(db, "u2", { roleKey: "java-backend-intern", budget: 20, analysisId: String(insertedId) }, T0))).status).toBe(404);
  });

  it("a known skill keeps its Show-it day even when it's lowest priority", async () => {
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10, knows: ["git"] }, T0);
    const { active } = await loadSprint(db, "u1", T0);
    const skillDays = [...new Set(active.tasks.filter((t) => t.skill).map((t) => t.skill))];
    expect(skillDays).toEqual(["java", "rest", "testing", "sql", "data-structures", "git"]); // oop (lowest practice) drops
    expect(active.tasks.find((t) => t.skill === "git")).toMatchObject({ kind: "show", day: 6 });
  });

  it("repeated and concurrent starts return the same sprint", async () => {
    const all = await Promise.all(Array.from({ length: 5 }, () => startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0)));
    expect(new Set(all.map((r) => r.id)).size).toBe(1);
    expect(all.filter((r) => r.created)).toHaveLength(1);
    expect(await db.collection("learningSprints").countDocuments()).toBe(1);
    expect(await db.collection("sprintOutcomes").countDocuments({ type: "started" })).toBe(1);
  });
});

describe("task selection rules", () => {
  it("respects budget and difficulty, never repeats items, and fills the day", async () => {
    await problem("Arrays", "easy");
    await problem("Hashing", "medium");
    await problem("Graphs", "hard");
    const content = await loadContent(db, T0);
    const skill = { key: "data-structures", label: "Data structures", status: "not_found" };
    expect(pickTasks({ skill, budget: 10, content, used: new Set() })[0].kind).toBe("curated");
    const used = new Set();
    const d20 = pickTasks({ skill, budget: 20, content, used });
    expect(d20.map((t) => [t.kind, t.difficulty])).toEqual([["dsa", "easy"]]); // 15 min, then no room for 10-min curated
    const d30 = pickTasks({ skill: { ...skill, status: "needs_evidence" }, budget: 30, content, used });
    expect(d30[0]).toMatchObject({ kind: "dsa", difficulty: "medium" }); // easy already used; never hard
    expect(d30.some((t) => t.difficulty === "hard")).toBe(false);
  });
});

describe("returning", () => {
  it("resumes at the same next action on a later visit and records the return once (no text in outcomes)", async () => {
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    const first = (await loadSprint(db, "u1", T0)).active.next.id;
    expect(await db.collection("sprintOutcomes").countDocuments({ type: "returned_within_7d" })).toBe(0); // same day
    const card = await todayCard(db, "u1", later(0, 5));
    expect(card).toMatchObject({ roleLabel: "Java Backend Intern", minutes: 10 });
    expect((await loadSprint(db, "u1", later(1))).active.next.id).toBe(first);
    await loadSprint(db, "u1", later(2));
    const outs = await db.collection("sprintOutcomes").find({}).toArray();
    expect(outs.filter((o) => o.type === "returned_within_7d")).toHaveLength(1);
    for (const o of outs) expect(Object.keys(o).sort()).toEqual(["_id", "at", "dayOffset", "roleKey", "sprintId", "type"]);
  });

  it("moves unfinished work forward after missed days and keeps completed work", async () => {
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    let { active } = await loadSprint(db, "u1", T0);
    const day1 = active.tasks.find((t) => t.day === 1);
    await taskAction(db, "u1", active.id, { taskId: day1.id, op: "done" }, T0);
    ({ active } = await loadSprint(db, "u1", later(3))); // Day 4; days 2–3 missed
    expect(active.today).toBe(4);
    expect(active.tasks.find((t) => t.id === day1.id)).toMatchObject({ day: 1, state: "done", carriedFrom: null });
    const moved = active.tasks.filter((t) => t.carriedFrom);
    expect(moved.map((t) => t.carriedFrom).sort()).toEqual([2, 3]);
    expect(moved.every((t) => t.day === 4)).toBe(true);
    expect(active.next.carriedFrom).toBe(2); // moved work comes before today's own
    expect(active.tasks.find((t) => t.kind === "deliverable").day).toBe(7);
  });
});

describe("results", () => {
  it("a weak quiz result completes the task and adds exactly one follow-up, which comes next", async () => {
    const q = await quiz("Java");
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    await db.collection("quizAttempts").insertOne({ quizId: new ObjectId(q), userId: "u1", status: "submitted", score: 2, total: 5 });
    await db.collection("quizAttempts").insertOne({ quizId: new ObjectId(q), userId: "u2", status: "submitted", score: 5, total: 5 }); // other student's
    let { active } = await loadSprint(db, "u1", T0);
    const qt = active.tasks.find((t) => t.kind === "quiz");
    expect(qt).toMatchObject({ state: "done", verified: true, result: { score: 2, total: 5, weak: true, via: "quiz" } });
    expect(active.next.followUp).toBe(true);
    expect(active.next.skill).toBe("java");
    expect(active.next.reason).toMatch(/2\/5/);
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.tasks.filter((t) => t.followUp)).toHaveLength(1);
    expect(await db.collection("sprintOutcomes").countDocuments({ type: "first_task_completed" })).toBe(1);
  });

  it("a weak result promotes an already-planned task for the skill instead of duplicating it", async () => {
    const q = await quiz("Java");
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 20 }, T0);
    let { active } = await loadSprint(db, "u1", T0);
    const planned = active.tasks.find((t) => t.day === 1 && t.kind === "curated");
    expect(planned).toBeTruthy(); // 5-min quiz + 10-min curated fit a 20-minute day
    await db.collection("quizAttempts").insertOne({ quizId: new ObjectId(q), userId: "u1", status: "submitted", score: 0, total: 5 });
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.tasks.filter((t) => t.title === planned.title)).toHaveLength(1);
    expect(active.next).toMatchObject({ id: planned.id, followUp: true });
    expect(active.next.reason).toMatch(/0\/5/);
  });

  it("DSA: a judged failure is weak (task stays to-do + follow-up); local all-pass completes it unverified", async () => {
    const easy = await problem("Arrays", "easy");
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 20 }, T0);
    let { active } = await loadSprint(db, "u1", T0);
    const dt = active.tasks.find((t) => t.kind === "dsa");
    expect(dt.href).toBe(`/dsa/${easy}`);
    await db.collection("dsaSubmissions").insertOne({ problemId: new ObjectId(easy), userId: "u1", kind: "submit", verdict: "wrong_answer", createdAt: new Date() });
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.tasks.find((t) => t.id === dt.id)).toMatchObject({ state: "todo", result: { weak: true } });
    expect(active.tasks.filter((t) => t.followUp)).toHaveLength(1);
    expect((await failure(taskAction(db, "u1", active.id, { taskId: dt.id, op: "done" }, T0))).code).toBe("verified_only");
    expect(await recordLocalPractice(db, "u1", { problemId: easy, passed: 1, total: 2 }, T0)).toMatchObject({ counted: true, completed: false });
    expect(await recordLocalPractice(db, "u1", { problemId: easy, passed: 2, total: 2 }, T0)).toMatchObject({ counted: true, completed: true });
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.tasks.find((t) => t.id === dt.id)).toMatchObject({ state: "done", verified: false, result: { via: "local" } });
    expect(active.activity).toEqual({ localRuns: 2, localPasses: 1 });
    expect(active.counts.verified).toBe(0);
    expect(await recordLocalPractice(db, "u2", { problemId: easy, passed: 2, total: 2 }, T0)).toEqual({ counted: false }); // no sprint
  });

  it("skip moves a task behind the rest; 'more practice' adds an easier task first and keeps the original", async () => {
    await startSprint(db, "u1", { roleKey: "python-data-analyst-intern", budget: 10 }, T0);
    let { active } = await loadSprint(db, "u1", T0);
    const first = active.next;
    const skipped = await taskAction(db, "u1", active.id, { taskId: first.id, op: "skip" }, T0);
    expect(skipped.message).toMatch(/comes back after your other practice/);
    expect(await taskAction(db, "u1", active.id, { taskId: first.id, op: "skip" }, T0)).toMatchObject({ message: "Already skipped." });
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.next.id).not.toBe(first.id);
    const second = active.next;
    const more = await taskAction(db, "u1", active.id, { taskId: second.id, op: "more" }, T0);
    expect(more.message).toMatch(/comes back after it/);
    await taskAction(db, "u1", active.id, { taskId: second.id, op: "more" }, T0); // repeat: no second follow-up
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.tasks.filter((t) => t.followUp)).toHaveLength(1);
    expect(active.next.followUp).toBe(true);
    // Finish everything else → the skipped task comes back before the deliverable.
    for (const t of active.tasks.filter((x) => x.state === "todo" && x.kind !== "deliverable")) await taskAction(db, "u1", active.id, { taskId: t.id, op: "done" }, T0);
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.next.id).toBe(first.id);
    await taskAction(db, "u1", active.id, { taskId: first.id, op: "done" }, T0);
    ({ active } = await loadSprint(db, "u1", T0));
    expect(active.next.kind).toBe("deliverable");
    // Confidence is stored separately from activity and evidence.
    await taskAction(db, "u1", active.id, { taskId: first.id, op: "confidence", confidence: 2 }, T0);
    expect((await sprintDoc("u1")).confidence).toEqual({ python: 2 });
  });
});

describe("evidence", () => {
  const evidence = {
    link: "https://github.com/test-user/test-repo",
    fields: { endpoint: "POST /students", tool: "JUnit 5", cases: "6", learned: "" },
    writeup: "I wrote six tests covering valid and invalid input for a small endpoint.",
    checklist: [true, true, false, true, true],
    bullet: "",
  };

  it("drafts the bullet only from submitted fields, stores privately, and completes the sprint", async () => {
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    const { active } = await loadSprint(db, "u1", T0);
    expect(bulletDraft("java-backend-intern", evidence.fields)).toBe(
      "Built and tested a POST /students endpoint in Java, writing 6 automated tests for valid and invalid input with JUnit 5; [what you fixed or learned].",
    );
    await saveEvidence(db, "u1", active.id, evidence, later(6));
    const doc = await sprintDoc("u1");
    expect(doc).toMatchObject({ status: "completed", evidence: { onProfile: false, link: evidence.link } });
    expect(doc.open).toBeUndefined();
    expect(doc.evidence.bullet).toContain("POST /students");
    expect(doc.tasks.find((t) => t.kind === "deliverable").state).toBe("done");
    const out = await db.collection("sprintOutcomes").findOne({ type: "evidence_saved" });
    expect(JSON.stringify(out)).not.toContain("github");
    expect((await loadSprint(db, "u1", later(6))).last.status).toBe("completed");
  });

  it("adds to the profile only on explicit choice, once, and can remove it", async () => {
    await db.collection("profiles").insertOne({ _id: "u1", name: "Test Student", projects: [] });
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    const { active } = await loadSprint(db, "u1", T0);
    expect((await failure(setOnProfile(db, "u1", active.id, true))).code).toBe("evidence_required");
    await saveEvidence(db, "u1", active.id, evidence, T0); // drafted bullet still has a [bracket]
    expect((await failure(setOnProfile(db, "u1", active.id, true))).code).toBe("bullet_unfinished");
    await saveEvidence(db, "u1", active.id, { ...evidence, bullet: "My own edited bullet." }, T0);
    expect((await db.collection("profiles").findOne({ _id: "u1" })).projects).toEqual([]); // private by default
    await Promise.all([setOnProfile(db, "u1", active.id, true), setOnProfile(db, "u1", active.id, true)]);
    const projects = (await db.collection("profiles").findOne({ _id: "u1" })).projects;
    expect(projects).toHaveLength(1);
    expect(projects[0]).toMatchObject({ title: "Test a small API endpoint", link: evidence.link, description: "My own edited bullet." });
    await setOnProfile(db, "u1", active.id, false);
    expect((await db.collection("profiles").findOne({ _id: "u1" })).projects).toEqual([]);
  });
});

describe("ownership", () => {
  it("another student can't read or change a sprint", async () => {
    await startSprint(db, "u1", { roleKey: "java-backend-intern", budget: 10 }, T0);
    const { active } = await loadSprint(db, "u1", T0);
    const t = active.next.id;
    expect(await loadSprint(db, "u2", T0)).toEqual({ active: null, last: null });
    expect(await todayCard(db, "u2", T0)).toBeNull();
    for (const call of [
      () => taskAction(db, "u2", active.id, { taskId: t, op: "skip" }, T0),
      () => saveEvidence(db, "u2", active.id, { link: "https://example.com/x", fields: {}, writeup: "x".repeat(50), checklist: [], bullet: "" }, T0),
      () => setOnProfile(db, "u2", active.id, true),
      () => endSprint(db, "u2", active.id),
      () => taskAction(db, "u1", "not-an-id", { taskId: t, op: "skip" }, T0),
    ]) {
      expect((await failure(call())).status).toBe(404);
    }
    expect((await sprintDoc("u1")).tasks.find((x) => x.id === t).state).toBe("todo");
    await endSprint(db, "u1", active.id);
    expect((await loadSprint(db, "u1", T0)).active).toBeNull();
    expect((await startSprint(db, "u1", { roleKey: "python-data-analyst-intern", budget: 30 }, T0)).created).toBe(true);
  });
});

describe("schema", () => {
  it("validates actions", () => {
    const id = "a".repeat(24);
    expect(sprintActionSchema.safeParse({ action: "start", roleKey: "java-backend-intern", budget: 20 }).success).toBe(true);
    expect(sprintActionSchema.safeParse({ action: "start", roleKey: "java-backend-intern", budget: 15 }).success).toBe(false);
    expect(sprintActionSchema.safeParse({ action: "start", roleKey: "astronaut", budget: 10 }).success).toBe(false);
    expect(sprintActionSchema.safeParse({ action: "task", sprintId: id, taskId: "abcdef123456", op: "confidence" }).success).toBe(false);
    const ev = { action: "evidence", sprintId: id, link: "https://github.com/a/b", fields: { endpoint: "x" }, writeup: "y".repeat(40), checklist: [true], bullet: "" };
    expect(sprintActionSchema.safeParse(ev).success).toBe(true);
    expect(sprintActionSchema.safeParse({ ...ev, link: "http://github.com/a/b" }).success).toBe(false);
    expect(sprintActionSchema.safeParse({ ...ev, link: "javascript:alert(1)" }).success).toBe(false);
    expect(sprintActionSchema.safeParse({ ...ev, fields: { "$where": "x" } }).success).toBe(false);
    expect(sprintActionSchema.safeParse({ ...ev, writeup: "short" }).success).toBe(false);
    expect(dayKey(new Date("2026-03-01T19:00:00Z"))).toBe("2026-03-02"); // IST day boundary
    expect(nextAction([])).toBeNull();
  });
});
