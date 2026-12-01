// Runs against a throwaway in-memory MongoDB. The "judge" here is a fake fetch
// used only in this test file — the app never fakes verdicts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { createProblem, evaluate, getProblemView, practiceList, saveDraft, setProblemStatus, updateProblem } from "@/lib/server/dsa";
import { runOnJudge } from "@/lib/server/judge";
import { dsaCreateSchema } from "@/lib/server/schemas";

let server;
let client;
let db;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("dsa-tests");
  await db.collection("dsaDrafts").createIndex({ problemId: 1, userId: 1, language: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of ["dsaProblems", "dsaDrafts", "dsaSubmissions", "auditLog"]) await db.collection(c).deleteMany({});
});

const values = (extra = {}) =>
  dsaCreateSchema.parse({
    values: {
      title: "Test Problem",
      topic: "Strings",
      difficulty: "easy",
      companies: ["Acme Test", "acme test", "Beta Test"],
      statement: "Echo the input back exactly.",
      examples: [{ input: "abc", output: "abc", explanation: "Same string." }],
      languages: ["python", "java"],
      timeLimitMs: 2000,
      sampleTests: [{ input: "abc", output: "abc" }],
      hiddenTests: [
        { input: "SECRET-INPUT-1", output: "SECRET-OUTPUT-1" },
        { input: "SECRET-INPUT-2", output: "SECRET-OUTPUT-2" },
      ],
      ...extra,
    },
  }).values;

async function live(extra) {
  const id = await createProblem(db, "admin-1", values(extra));
  await setProblemStatus(db, "admin-1", id, "publish");
  return id;
}

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

/** Fake judge for tests only: answers per test with the given oks. */
function fakeJudge(build) {
  return async (_url, init) => {
    const job = JSON.parse(init.body);
    return { ok: true, json: async () => build(job) };
  };
}
const judgeOpts = (fetchImpl) => ({ ready: true, url: "https://judge.test.invalid", token: "test-token", fetchImpl });

describe("authoring", () => {
  it("requires hidden tests and dedupes companies; locks after publish", async () => {
    expect(dsaCreateSchema.safeParse({ values: { ...values(), hiddenTests: [] } }).success).toBe(false);
    expect(dsaCreateSchema.safeParse({ values: { ...values(), languages: ["cobol"] } }).success).toBe(false);
    expect(values().companies).toEqual(["Acme Test", "Beta Test"]); // first spelling wins
    const id = await live();
    expect((await failure(updateProblem(db, id, 2, values()))).code).toBe("locked");
  });
});

describe("practice", () => {
  it("never exposes hidden tests in lists or problem views", async () => {
    const id = await live();
    const list = await practiceList(db, "u1");
    const view = await getProblemView(db, "u1", id);
    for (const payload of [list, view]) {
      const s = JSON.stringify(payload);
      expect(s).not.toContain("SECRET");
      expect(s).not.toContain("hiddenTests");
    }
    expect(view.sampleTests).toEqual([{ input: "abc", output: "abc" }]);
  });

  it("builds tracks from published problems and filters by company, topic, difficulty and status", async () => {
    const a = await live({ title: "Alpha", companies: ["Acme Test"], topic: "Strings", difficulty: "easy" });
    await live({ title: "Beta", companies: ["Beta Test"], topic: "Arrays", difficulty: "medium" });
    await createProblem(db, "admin-1", values({ title: "Draft only", companies: ["Hidden Co"] }));
    let r = await practiceList(db, "u1");
    expect(r.tracks).toEqual(["Acme Test", "Beta Test"]);
    await live({ title: "Gamma", companies: ["Beta Test"], topic: "Graphs", difficulty: "hard" });
    r = await practiceList(db, "u1");
    // busiest company first, with published-problem counts (drafts don't count)
    expect(r.topTracks).toEqual([{ name: "Beta Test", count: 2 }, { name: "Acme Test", count: 1 }]);
    expect((await practiceList(db, "u1", { company: "acme test" })).rows.map((x) => x.title)).toEqual(["Alpha"]);
    expect((await practiceList(db, "u1", { topic: "arrays" })).rows.map((x) => x.title)).toEqual(["Beta"]);
    expect((await practiceList(db, "u1", { difficulty: "medium" })).rows.map((x) => x.title)).toEqual(["Beta"]);
    await saveDraft(db, "u1", a, "python", "print(input())");
    r = await practiceList(db, "u1", { status: "in_progress" });
    expect(r.rows.map((x) => x.title)).toEqual(["Alpha"]);
    expect((await practiceList(db, "u2", { status: "in_progress" })).rows).toEqual([]); // per-member status
  });

  it("keeps drafts per member and language; rejects disallowed languages", async () => {
    const id = await live();
    await saveDraft(db, "u1", id, "python", "v1");
    await saveDraft(db, "u1", id, "python", "v2");
    await saveDraft(db, "u1", id, "java", "class Main {}");
    expect(await db.collection("dsaDrafts").countDocuments()).toBe(2);
    expect((await getProblemView(db, "u1", id)).drafts.python).toBe("v2");
    expect((await getProblemView(db, "u2", id)).drafts).toEqual({});
    expect((await failure(saveDraft(db, "u1", id, "cpp", "x"))).status).toBe(400);
  });
});

describe("judge boundary", () => {
  it("refuses to run without a configured judge, saves the draft, records nothing", async () => {
    const id = await live();
    const e = await failure(evaluate(db, "u1", id, { kind: "submit", language: "python", code: "print(1)" }, { ready: false }));
    expect(e.status).toBe(503);
    expect(await db.collection("dsaSubmissions").countDocuments()).toBe(0);
    expect((await getProblemView(db, "u1", id)).drafts.python).toBe("print(1)");
  });

  it("accepts only when every test passes and stores only sample details", async () => {
    const id = await live();
    const all = fakeJudge((job) => ({ verdict: "accepted", results: job.tests.map(() => ({ ok: true, actual: "x" })) }));
    const r = await evaluate(db, "u1", id, { kind: "submit", language: "python", code: "ok" }, judgeOpts(all));
    expect(r).toMatchObject({ verdict: "accepted", passed: 3, total: 3 });
    expect(r.cases).toHaveLength(1); // the one sample, never the hidden ones
    expect(JSON.stringify(r)).not.toContain("SECRET");
    expect((await getProblemView(db, "u1", id)).status).toBe("solved");
  });

  it("sends hidden tests only on submit, not on run", async () => {
    const id = await live();
    let seen = 0;
    const counting = fakeJudge((job) => {
      seen = job.tests.length;
      return { verdict: "wrong_answer", results: job.tests.map((_, i) => ({ ok: i === 0 })) };
    });
    const run = await evaluate(db, "u1", id, { kind: "run", language: "python", code: "x" }, judgeOpts(counting));
    expect(seen).toBe(1);
    expect(run).toMatchObject({ verdict: "wrong_answer", passed: 1, total: 1 });
    await evaluate(db, "u1", id, { kind: "submit", language: "python", code: "x" }, judgeOpts(counting));
    expect(seen).toBe(3);
    expect((await getProblemView(db, "u1", id)).status).toBe("in_progress");
  });

  it("maps malformed, inconsistent, failing and slow judge responses to judge_error", async () => {
    const job = { language: "python", code: "x", tests: [{ input: "a", expected: "a" }], timeLimitMs: 1000 };
    const opts = (fetchImpl, extra = {}) => ({ url: "https://judge.test.invalid", token: "t", fetchImpl, ...extra });
    expect((await runOnJudge(job, opts(fakeJudge(() => ({ verdict: "maybe" }))))).verdict).toBe("judge_error");
    expect((await runOnJudge(job, opts(fakeJudge(() => ({ verdict: "accepted", results: [] }))))).verdict).toBe("judge_error");
    expect((await runOnJudge(job, opts(fakeJudge(() => ({ verdict: "accepted", results: [{ ok: false }] }))))).verdict).toBe("judge_error");
    expect((await runOnJudge(job, opts(async () => ({ ok: false, status: 500 })))).verdict).toBe("judge_error");
    const slow = (_u, init) => new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));
    const t = await runOnJudge(job, opts(slow, { timeoutMs: 50 }));
    expect(t).toMatchObject({ verdict: "judge_error" });
    expect(t.message).toContain("timed out");
    expect((await runOnJudge(job, { url: "", token: "", fetchImpl: slow })).message).toContain("isn't configured");
  });
});
