import "server-only";
import { ObjectId } from "mongodb";
import { escapeRegex } from "./profiles";
import { judgeReady, runOnJudge } from "./judge";

export class DsaError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const err = (s, c, m) => new DsaError(s, c, m);
const NOT_FOUND = () => err(404, "not_found", "This problem isn't available.");

function oid(id) {
  if (!ObjectId.isValid(id)) throw NOT_FOUND();
  return new ObjectId(id);
}

// ---------------- admin ----------------

const prepared = (values) => ({ ...values, companiesLower: values.companies.map((c) => c.toLowerCase()) });

export async function createProblem(db, adminId, values) {
  const now = new Date();
  const { insertedId } = await db.collection("dsaProblems").insertOne({ ...prepared(values), status: "draft", version: 1, createdBy: String(adminId), createdAt: now, updatedAt: now });
  return String(insertedId);
}

export async function updateProblem(db, id, version, values) {
  const _id = oid(id);
  const res = await db.collection("dsaProblems").updateOne({ _id, version, status: "draft" }, { $set: { ...prepared(values), updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount === 1) return;
  const p = await db.collection("dsaProblems").findOne({ _id }, { projection: { status: 1 } });
  if (!p) throw NOT_FOUND();
  if (p.status !== "draft") throw err(409, "locked", "Published problems can't be edited. Archive it and create a new one.");
  throw err(409, "stale", "This problem changed since you opened it. Reload and try again.");
}

export async function setProblemStatus(db, adminId, id, action) {
  const _id = oid(id);
  const from = action === "publish" ? "draft" : { $ne: "archived" };
  const res = await db
    .collection("dsaProblems")
    .updateOne({ _id, status: from }, { $set: { status: action === "publish" ? "published" : "archived", updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount !== 1) throw err(409, "wrong_status", action === "publish" ? "Only drafts can be published." : "Already archived.");
  await db.collection("auditLog").insertOne({ at: new Date(), actorId: String(adminId), action: `dsa.${action}`, target: { type: "dsaProblem", id: _id } });
}

export async function adminProblems(db) {
  const docs = await db
    .collection("dsaProblems")
    .find({}, { projection: { title: 1, topic: 1, difficulty: 1, companies: 1, status: 1, hiddenTests: 1, updatedAt: 1 } })
    .sort({ updatedAt: -1 })
    .limit(300)
    .toArray();
  const solved = await db.collection("dsaSubmissions").aggregate([{ $match: { kind: "submit", verdict: "accepted" } }, { $group: { _id: "$problemId", users: { $addToSet: "$userId" } } }]).toArray();
  const byId = new Map(solved.map((s) => [String(s._id), s.users.length]));
  return docs.map((d) => ({ id: String(d._id), title: d.title, topic: d.topic, difficulty: d.difficulty, companies: d.companies, status: d.status, hiddenCount: d.hiddenTests.length, solvers: byId.get(String(d._id)) || 0 }));
}

export async function getProblemForEdit(db, id) {
  const p = await db.collection("dsaProblems").findOne({ _id: oid(id) });
  if (!p) return null;
  const { title, topic, difficulty, companies, statement, constraints, examples, languages, timeLimitMs, sampleTests, hiddenTests } = p;
  const tags = p.tags || [];
  return { id: String(p._id), status: p.status, version: p.version, values: { title, topic, difficulty, tags, companies, statement, constraints, examples, languages, timeLimitMs, sampleTests, hiddenTests } };
}

// ---------------- members ----------------

async function statusMap(db, userId, problemIds) {
  const [subs, drafts] = await Promise.all([
    db.collection("dsaSubmissions").aggregate([{ $match: { userId: String(userId), problemId: { $in: problemIds } } }, { $group: { _id: "$problemId", accepted: { $max: { $cond: [{ $and: [{ $eq: ["$kind", "submit"] }, { $eq: ["$verdict", "accepted"] }] }, 1, 0] } } } }]).toArray(),
    db.collection("dsaDrafts").distinct("problemId", { userId: String(userId), problemId: { $in: problemIds } }),
  ]);
  const map = new Map();
  for (const id of drafts) map.set(String(id), "in_progress");
  for (const s of subs) map.set(String(s._id), s.accepted ? "solved" : "in_progress");
  return map;
}

/** Problem shape for members: never includes hidden tests. */
function memberView(p) {
  return {
    id: String(p._id),
    title: p.title,
    topic: p.topic,
    difficulty: p.difficulty,
    companies: p.companies,
    statement: p.statement,
    constraints: p.constraints || "",
    examples: p.examples,
    languages: p.languages,
    timeLimitMs: p.timeLimitMs,
    sampleTests: p.sampleTests,
  };
}

export async function practiceList(db, userId, { company = "", topic = "", difficulty = "", status = "" } = {}) {
  const tracks = await db.collection("dsaProblems").distinct("companies", { status: "published" });
  const topics = await db.collection("dsaProblems").distinct("topic", { status: "published" });
  const filter = { status: "published" };
  if (company) filter.companiesLower = company.toLowerCase();
  if (topic) filter.topic = new RegExp(`^${escapeRegex(topic)}$`, "i");
  if (difficulty) filter.difficulty = difficulty;
  const docs = await db.collection("dsaProblems").find(filter, { projection: { hiddenTests: 0 } }).sort({ createdAt: 1, _id: 1 }).limit(300).toArray();
  const statuses = await statusMap(db, userId, docs.map((d) => d._id));
  const rows = docs
    .map((d) => ({ ...memberView(d), status: statuses.get(String(d._id)) || "new" }))
    .filter((r) => !status || r.status === status);
  const counts = await db
    .collection("dsaProblems")
    .aggregate([{ $match: { status: "published" } }, { $unwind: "$companiesLower" }, { $group: { _id: "$companiesLower", n: { $sum: 1 } } }])
    .toArray();
  const countOf = new Map(counts.map((c) => [c._id, c.n]));
  const names = [...new Map(tracks.map((t) => [t.toLowerCase(), t])).values()].sort((a, b) => a.localeCompare(b));
  // Busiest company tracks first (ties alphabetical), with problem counts for the picker.
  const topTracks = names
    .map((name) => ({ name, count: countOf.get(name.toLowerCase()) || 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { tracks: names, topTracks, topics: topics.sort(), rows };
}

export async function getProblemView(db, userId, id) {
  if (!ObjectId.isValid(id)) return null;
  const p = await db.collection("dsaProblems").findOne({ _id: new ObjectId(id), status: "published" }, { projection: { hiddenTests: 0 } });
  if (!p) return null;
  const [drafts, history, statuses] = await Promise.all([
    db.collection("dsaDrafts").find({ problemId: p._id, userId: String(userId) }).toArray(),
    db.collection("dsaSubmissions").find({ problemId: p._id, userId: String(userId) }, { projection: { code: 0 } }).sort({ createdAt: -1 }).limit(20).toArray(),
    statusMap(db, userId, [p._id]),
  ]);
  return {
    ...memberView(p),
    status: statuses.get(String(p._id)) || "new",
    drafts: Object.fromEntries(drafts.map((d) => [d.language, d.code])),
    lastLanguage: drafts.sort((a, b) => b.updatedAt - a.updatedAt)[0]?.language || null,
    history: history.map((h) => ({ id: String(h._id), kind: h.kind, language: h.language, verdict: h.verdict, passed: h.passed, total: h.total, message: h.message || "", createdAt: h.createdAt.toISOString() })),
    judgeReady: judgeReady(),
  };
}

async function publishedProblem(db, id, language) {
  const p = await db.collection("dsaProblems").findOne({ _id: oid(id), status: "published" });
  if (!p) throw NOT_FOUND();
  if (!p.languages.includes(language)) throw err(400, "validation_failed", "That language isn't allowed for this problem.");
  return p;
}

export async function saveDraft(db, userId, id, language, code) {
  const p = await publishedProblem(db, id, language);
  await db.collection("dsaDrafts").updateOne({ problemId: p._id, userId: String(userId), language }, { $set: { code, updatedAt: new Date() } }, { upsert: true });
}

/**
 * Run sample tests ("run") or sample + hidden tests ("submit") on the external judge.
 * Saves the draft first. Without a configured judge: throws 503 and records nothing.
 */
export async function evaluate(db, userId, id, { kind, language, code }, opts = {}) {
  const p = await publishedProblem(db, id, language);
  await saveDraft(db, userId, id, language, code);
  if (!(opts.ready ?? judgeReady())) {
    // BUG-E2E-API-01: name the missing service, like every other 503 (docs/ARCHITECTURE.md §5).
    throw Object.assign(err(503, "service_unavailable", "The code runner isn't configured yet, so code can't be run. Your draft is saved."), { service: "judge" });
  }
  const samples = p.sampleTests.map((t) => ({ input: t.input, expected: t.output }));
  const tests = kind === "run" ? samples : [...samples, ...p.hiddenTests.map((t) => ({ input: t.input, expected: t.output }))];
  if (!tests.length) throw err(422, "no_tests", "This problem has no sample tests to run. Submit to check against the full test set.");
  const result = await runOnJudge({ language, code, tests, timeLimitMs: p.timeLimitMs }, opts);
  const passed = result.results.filter((r) => r.ok).length;
  // Per-case details only for SAMPLE tests; hidden tests are summarised as passed/total.
  const cases = result.results.slice(0, samples.length).map((r, i) => ({ input: samples[i].input, expected: samples[i].expected, actual: r.actual ?? null, ok: r.ok }));
  const doc = {
    problemId: p._id,
    userId: String(userId),
    language,
    code,
    kind,
    verdict: result.verdict,
    passed: result.verdict === "judge_error" ? 0 : passed,
    total: tests.length,
    cases: result.verdict === "judge_error" ? [] : cases,
    message: result.message,
    ...(opts.extra || {}),
    createdAt: new Date(),
  };
  const { insertedId } = await db.collection("dsaSubmissions").insertOne(doc);
  return { id: String(insertedId), verdict: doc.verdict, passed: doc.passed, total: doc.total, cases: doc.cases, message: doc.message };
}
