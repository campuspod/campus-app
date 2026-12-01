// F15 redesign: ATS estimate, recommendations, builder, PDF, recheck/compare,
// modules and Question Practice. In-memory MongoDB; all data is test-only.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { randomUUID } from "node:crypto";
import { analyze, getAnalysis, listAnalyses, saveResume } from "@/lib/server/learning";
import { baselineKey, blanksIn, extractRequirements, fillBlanks, recommend, scoreResume } from "@/lib/server/ats-score";
import { applyEvidence, applySuggestion, compareAnalyses, createDraft, createEvidence, draftToText, getDraft, importFromText, recheck, saveDraft, undoApplied } from "@/lib/server/resume-builder";
import { moduleAction, practiceSet } from "@/lib/server/learning-progress";
import { resumePdf, unsupportedChars } from "@/lib/server/pdf";
import { extractText } from "@/lib/server/resume-text";
import { MODULES } from "@/lib/shared/learning-modules";
import { analyzeSchema, draftActionSchema, evidenceSchema } from "@/lib/server/schemas";

let server;
let client;
let db;
const COLS = ["resumes", "learningAnalyses", "resumeDrafts", "resumeEvidence", "learningProgress", "quizzes", "quizAttempts", "dsaProblems", "dsaSubmissions", "profiles", "user"];

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("redesign-tests");
  await db.collection("resumes").createIndex({ userId: 1, sha256: 1 }, { unique: true });
  await db.collection("learningAnalyses").createIndex({ userId: 1, requestId: 1 }, { unique: true });
  await db.collection("resumeDrafts").createIndex({ userId: 1, requestId: 1 }, { unique: true });
  await db.collection("learningProgress").createIndex({ userId: 1, skill: 1 }, { unique: true });
});
afterAll(async () => {
  await client?.close();
  await server?.stop();
});
beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

const JD = [
  "Backend Developer Intern",
  "About the role: you will help our platform team.",
  "Requirements:",
  "- Strong knowledge of Java and REST APIs",
  "- Experience with SQL databases",
  "- Writing unit tests",
  "- Clear communication with the product team about trade-offs",
  "Nice to have:",
  "- Docker",
  "- Familiarity with Git workflows",
].join("\n");

const RESUME = [
  "Test Student",
  "test.student@example.test | +91 98765 43210",
  "Summary",
  "Final-year computer science student who enjoys building things.",
  "Skills",
  "Java, Postgres, Git, HTML",
  "Projects",
  "Library Tracker",
  "Built a Java REST API for book loans with Spring Boot",
  "Designed Postgres tables for loans and members",
  "Education",
  "Test Institute of Technology, B.Tech Computer Science, 2027",
].join("\n");

async function resume(userId, text = RESUME) {
  const { insertedId } = await db.collection("resumes").insertOne({ userId, source: "upload", fileName: "cv.pdf", type: "pdf", size: 1000, sha256: randomUUID(), text, chars: text.length, createdAt: new Date() });
  return String(insertedId);
}
const body = (resumeId, extra = {}) => analyzeSchema.parse({ resumeId, opportunity: "internship", role: "Backend Developer Intern", jd: JD, requestId: randomUUID(), ...extra });
async function failure(p) {
  try {
    await p;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

describe("ATS estimate (ats-v1)", () => {
  it("extracts required / preferred / unclear with JD excerpts and reports unassessed lines", () => {
    const r = extractRequirements(JD);
    const lvl = Object.fromEntries(r.items.map((i) => [i.key, i.level]));
    expect(lvl).toMatchObject({ java: "required", rest: "required", sql: "required", testing: "required", communication: "required", docker: "preferred", git: "preferred" });
    expect(r.items.find((i) => i.key === "sql").jdExcerpt).toBe("Experience with SQL databases");
    expect(r.unassessed.some((l) => l.startsWith("About the role"))).toBe(true);
    // No headings, no markers → unclear.
    const flat = extractRequirements("We use Python and pandas daily. Our dashboards are built in Tableau for the sales team.");
    expect(flat.items.every((i) => i.level === "unclear")).toBe(true);
    expect(flat.structured).toBe(false);
  });

  it("scores reproducibly with documented parts, synonyms, and no credit for repetition", () => {
    const a = scoreResume({ resumeText: RESUME, jd: JD, role: "Backend Developer Intern" });
    const b = scoreResume({ resumeText: RESUME, jd: JD, role: "Backend Developer Intern" });
    expect(a.total).toBe(b.total);
    expect(a.version).toBe("ats-v1");
    expect(Object.values(a.parts).reduce((n, p) => n + p.max, 0)).toBe(100);
    const by = Object.fromEntries(a.skills.map((s) => [s.key, s]));
    expect(by.sql.status).toBe("evidenced"); // "Postgres" in a project line counts as SQL
    expect(by.sql.evidence.term).toBe("Postgres");
    expect(by.rest.status).toBe("evidenced");
    expect(by.git.status).toBe("needs_evidence"); // only listed
    expect(by.testing.status).toBe("not_found");
    // Repeating keywords changes nothing.
    const spam = RESUME.replace("Java, Postgres, Git, HTML", "Java, Java, Java, Postgres, SQL, SQL, Git, Git, HTML, testing testing");
    const s1 = scoreResume({ resumeText: spam, jd: JD, role: "Backend Developer Intern" });
    const s2 = scoreResume({ resumeText: spam.replace("testing testing", "testing"), jd: JD, role: "Backend Developer Intern" });
    expect(s1.total).toBe(s2.total);
    expect(s1.parts).toEqual(s2.parts);
    // Limitations are surfaced.
    const kinds = a.details.limits.map((l) => l.kind);
    expect(kinds).toContain("jd_unassessed");
    expect(kinds).toContain("proficiency");
    expect(kinds).toContain("sections"); // no Experience heading
    expect(() => scoreResume({ resumeText: RESUME, jd: "We are a friendly team in Pune. Apply now please, thanks a lot!", role: "x" })).toThrow(/recognise/);
  });

  it("baseline key ignores whitespace/case but changes with the job", () => {
    const k = baselineKey({ opportunity: "internship", role: "Backend Developer Intern", jd: JD });
    expect(baselineKey({ opportunity: "internship", role: " backend developer intern ", jd: JD.toUpperCase().replace(/\n/g, "\n  ") })).toBe(k);
    expect(baselineKey({ opportunity: "internship", role: "Backend Developer Intern", jd: `${JD}\n- Kafka` })).not.toBe(k);
  });

  it("recommends grounded, section-grouped changes; facts stay blank until supplied", () => {
    const sc = scoreResume({ resumeText: RESUME, jd: JD, role: "Backend Developer Intern" });
    const recs = recommend({ skills: sc.skills, lines: sc.lines, role: "Backend Developer Intern" });
    const kinds = recs.map((r) => r.kind);
    expect(kinds[0]).toBe("missing_required"); // missing required first
    expect(recs.find((r) => r.kind === "missing_required" && r.skill === "testing")).toBeTruthy();
    const exact = recs.find((r) => r.kind === "exact_term" && r.skill === "sql");
    expect(exact).toMatchObject({ section: "Skills", add: "Postgres (SQL)", replaceTerm: "Postgres" });
    const skillsAdd = recs.find((r) => r.kind === "skills_add" && r.skill === "rest");
    expect(skillsAdd.add).toBe("REST APIs");
    const api = recs.find((r) => r.kind === "api_detail");
    expect(api.current).toBe("Built a Java REST API for book loans with Spring Boot");
    expect(blanksIn(api.suggested).map((b) => b.key)).toEqual(["endpoints", "auth", "tool"]);
    expect(fillBlanks(api.suggested, { endpoints: "GET/POST /loans" }).ok).toBe(false);
    const summary = recs.find((r) => r.kind === "summary");
    expect(summary.suggested).toContain("[[degree|"); // degree must come from the student
    // Nothing invented: no suggestion names a tool/metric that isn't in the résumé or a blank.
    for (const r of recs) expect(r.suggested.replace(/\[\[[^\]]*\]\]/g, "")).not.toMatch(/\d+%|users|JUnit/);
    expect(recs.filter((r) => r.kind === "exact_term").map((r) => r.skill)).toEqual(["sql"]); // "REST API" vs "REST APIs" isn't a different term
    expect(exact.suggested).toBe("Java, Postgres (SQL), Git, HTML");
  });
});

describe("analyze → recommendations → build → recheck → compare", () => {
  it("runs the full flow and preserves both versions and the original report", async () => {
    const rid = await resume("u1");
    const first = await analyze(db, "u1", body(rid));
    const a = await getAnalysis(db, "u1", first.id);
    expect(a.score.total).toBeGreaterThan(0);
    expect(a.baselineId).toBe(first.id); // first analysis for this job is the baseline

    const d = await createDraft(db, "u1", { analysisId: first.id, from: "resume", requestId: randomUUID() });
    let draft = await getDraft(db, "u1", d.id);
    expect(draft.content.contact.email).toBe("test.student@example.test");
    expect(draft.content.skills).toEqual(["Java", "Postgres", "Git", "HTML"]);

    const recs = a.recommendations;
    const api = recs.find((r) => r.kind === "api_detail");
    const missing = recs.find((r) => r.kind === "missing_required" && r.skill === "testing");
    const exact = recs.find((r) => r.kind === "exact_term");
    // Facts required: refused until supplied.
    expect((await failure(applySuggestion(db, "u1", d.id, { version: draft.version, analysisId: first.id, suggestionId: api.id, values: {} }))).code).toBe("needs_facts");
    await applySuggestion(db, "u1", d.id, { version: draft.version, analysisId: first.id, suggestionId: api.id, values: { endpoints: "GET and POST /loans", auth: "JWT sign-in", tool: "JUnit and MockMvc" } });
    draft = await getDraft(db, "u1", d.id);
    await applySuggestion(db, "u1", d.id, { version: draft.version, analysisId: first.id, suggestionId: exact.id, values: {} });
    draft = await getDraft(db, "u1", d.id);
    await applySuggestion(db, "u1", d.id, { version: draft.version, analysisId: first.id, suggestionId: missing.id, values: { what: "Wrote 12 JUnit tests for the loan service", outcome: "catching two date bugs before the demo" } });
    draft = await getDraft(db, "u1", d.id);
    expect(draft.content.skills).toContain("Postgres (SQL)");
    expect(draft.content.skills).not.toContain("Postgres");
    expect(draft.content.skills).toContain("Testing");
    const bullets = draft.content.projects[0].bullets;
    expect(bullets.find((b) => b.startsWith("Built a Java REST API"))).toContain("JUnit and MockMvc"); // replaced in place
    expect(bullets.filter((b) => b.startsWith("Built a Java REST API"))).toHaveLength(1);
    expect(draft.applied).toHaveLength(3);
    // Re-applying is a no-op; a stale version is refused.
    expect((await applySuggestion(db, "u1", d.id, { version: draft.version, analysisId: first.id, suggestionId: api.id, values: { endpoints: "x", auth: "y", tool: "z" } })).already).toBe(true);
    expect((await failure(applySuggestion(db, "u1", d.id, { version: 1, analysisId: first.id, suggestionId: missing.id, values: {} }))).code).toBe("stale");

    // Undo one change, then redo it.
    const exactEntry = draft.applied.find((x) => x.refId === exact.id);
    await undoApplied(db, "u1", d.id, { version: draft.version, appliedId: exactEntry.id });
    draft = await getDraft(db, "u1", d.id);
    expect(draft.content.skills).toContain("Postgres");
    await applySuggestion(db, "u1", d.id, { version: draft.version, analysisId: first.id, suggestionId: exact.id, values: {} });
    draft = await getDraft(db, "u1", d.id);

    // Recheck needs a saved version.
    expect((await failure(recheck(db, "u1", d.id, { requestId: randomUUID() }))).code).toBe("unsaved");
    draft.content.experience = [{ title: "Teaching Assistant", org: "Test Institute", dates: "2025", bullets: ["Helped 40 students debug Java assignments"] }];
    const saved = await saveDraft(db, "u1", d.id, { version: draft.version, content: draft.content });
    expect(saved.version).toBe(1);
    const again = await saveDraft(db, "u1", d.id, { version: draft.version + 1, content: draft.content }); // same content → same version
    expect(again.resumeId).toBe(saved.resumeId);

    const reqId = randomUUID();
    const [rc, rc2] = await Promise.all([recheck(db, "u1", d.id, { requestId: reqId }), recheck(db, "u1", d.id, { requestId: reqId })]);
    expect(rc.id).toBe(rc2.id); // duplicate recheck → one analysis
    const cmp = await compareAnalyses(db, "u1", rc.id);
    expect(cmp.before.id).toBe(first.id);
    expect(cmp.after.total).toBeGreaterThan(cmp.before.total);
    expect(cmp.delta).toBe(cmp.after.total - cmp.before.total);
    expect(cmp.improved.map((c) => c.key)).toContain("testing");
    expect(cmp.improved.find((c) => c.key === "testing").edits.length).toBe(1);
    expect(cmp.remaining.some((c) => c.key === "docker")).toBe(true);
    const after = await getAnalysis(db, "u1", rc.id);
    expect(after.baselineId).toBe(first.id); // same job → same baseline
    // Both versions and the original report are preserved.
    expect(await db.collection("resumes").countDocuments({ userId: "u1" })).toBe(2);
    expect((await getAnalysis(db, "u1", first.id)).score.total).toBe(cmp.before.total);

    // Changing the job starts a separate baseline; it can't be compared with the old one.
    const other = await analyze(db, "u1", body(saved.resumeId, { jd: `${JD}\n- Kafka streaming` }));
    expect((await getAnalysis(db, "u1", other.id)).baselineId).toBe(other.id);
    expect(await compareAnalyses(db, "u1", other.id)).toBeNull();
    expect((await listAnalyses(db, "u1")).map((x) => x.baselineId)).toContain(first.id);
  });

  it("evidence bullets come only from the student's answers and apply to the draft", async () => {
    const rid = await resume("u1");
    const first = await analyze(db, "u1", body(rid));
    const d = await createDraft(db, "u1", { analysisId: first.id, from: "resume", requestId: randomUUID() });
    const fields = evidenceSchema.parse({ skill: "docker", source: "self", fields: { kind: "project", where: "Library Tracker", what: "Containerised the API with a Dockerfile", tools: "Docker", outcome: "", link: "" } }).fields;
    const ev = await createEvidence(db, "u1", { skill: "docker", source: "self", fields });
    expect(ev.bullet).toBe("Containerised the API with a Dockerfile using Docker.");
    const draft = await getDraft(db, "u1", d.id);
    await applyEvidence(db, "u1", d.id, { version: draft.version, evidenceId: ev.id });
    const after = await getDraft(db, "u1", d.id);
    expect(after.content.skills).toContain("Docker");
    expect(after.content.projects.some((p) => p.bullets.includes(ev.bullet))).toBe(true);
    // Another student can't use it.
    expect((await failure(applyEvidence(db, "u2", d.id, { version: after.version, evidenceId: ev.id }))).status).toBe(404);
  });
});

describe("PDF", () => {
  it("renders a text-selectable PDF that extracts back to the résumé text", async () => {
    const content = importFromText(RESUME);
    content.contact.name = "Test Student";
    content.projects[0].bullets.push("Wrote 12 JUnit tests – caught 2 bugs “early”; é ok");
    const pdf = resumePdf(content);
    expect(pdf.subarray(0, 8).toString()).toBe("%PDF-1.4");
    const text = await extractText(pdf, "pdf");
    expect(text).toContain("Test Student");
    expect(text).toContain("Built a Java REST API for book loans");
    expect(text).toContain("SKILLS");
    expect(text).toContain("é ok");
    expect(unsupportedChars("₹500 and नमस्ते")).toContain("₹");
    expect(unsupportedChars(draftToText(content))).toEqual([]);
    // A long résumé spills onto a second page.
    content.projects[0].bullets = Array.from({ length: 12 }, (_, i) => `Bullet ${i} ${"word ".repeat(40)}`);
    content.experience = Array.from({ length: 6 }, (_, i) => ({ title: `Role ${i}`, org: "Test Org", dates: "2025", bullets: Array.from({ length: 8 }, () => "words ".repeat(30)) }));
    expect((resumePdf(content).toString("latin1").match(/\/Type \/Page /g) || []).length).toBeGreaterThan(1);
  });
});

describe("modules and Question Practice", () => {
  it("grades the checkpoint on the server, keeps a pass, and completes only with the task done", async () => {
    const sql = MODULES.find((m) => m.skill === "sql");
    const right = sql.checkpoint.map((q) => q.answer);
    const wrong = sql.checkpoint.map((q) => (q.answer + 1) % q.options.length);
    let p = await moduleAction(db, "u1", "sql", { action: "checkpoint", answers: wrong });
    expect(p.checkpoint).toMatchObject({ correct: 0, passed: false });
    expect(p.checkpoint.results[0].explanation).toBeTruthy();
    p = await moduleAction(db, "u1", "sql", { action: "checkpoint", answers: right });
    expect(p.checkpoint.passed).toBe(true);
    expect(p.completed).toBe(false); // task not done yet
    p = await moduleAction(db, "u1", "sql", { action: "checkpoint", answers: wrong });
    expect(p.checkpoint.passed).toBe(true); // a later miss keeps the pass
    p = await moduleAction(db, "u1", "sql", { action: "task" });
    expect(p.completed).toBe(true);
    expect((await moduleAction(db, "u2", "sql", { action: "open", section: "lesson" })).completed).toBe(false); // per student
    expect((await failure(moduleAction(db, "u1", "kubernetes", { action: "task" }))).status).toBe(404);
  });

  it("recommends published practice for current gaps, with previous attempts, and an empty state", async () => {
    const now = new Date();
    const q = (await db.collection("quizzes").insertOne({ status: "published", title: "Test unit testing basics", topic: "Testing", tags: ["unit testing"], kind: "daily", questions: [{}, {}], durationMin: 5, opensAt: new Date(now - 3600e3), closesAt: new Date(+now + 3600e3) })).insertedId;
    await db.collection("quizAttempts").insertOne({ userId: "u1", quizId: q, status: "submitted", score: 1, total: 2 });
    await db.collection("dsaProblems").insertOne({ status: "published", title: "Test arrays easy", topic: "Arrays", difficulty: "easy", createdAt: now });
    const rid = await resume("u1");
    await analyze(db, "u1", body(rid));
    const set = await practiceSet(db, "u1", {}, now);
    expect(set.gaps.map((g) => g.key)).toContain("testing");
    const testing = set.groups.find((g) => g.key === "testing");
    expect(testing.items[0]).toMatchObject({ type: "quiz", previous: "Scored 1/2 — see explanations", href: `/quizzes/${q}/review` });
    const docker = set.groups.find((g) => g.key === "docker");
    expect(docker.items).toEqual([]); // no material → empty state
    const filtered = await practiceSet(db, "u1", { skill: "data-structures", difficulty: "hard" }, now);
    expect(filtered.groups[0].items).toEqual([]);
    expect((await practiceSet(db, "u2", {}, now)).gaps).toEqual([]); // other students see none of this
  });
});

describe("privacy and duplicates", () => {
  it("keeps everything owner-only and de-duplicates repeated requests", async () => {
    const rid = await resume("u1");
    const b = body(rid);
    const [x, y] = await Promise.all([analyze(db, "u1", b), analyze(db, "u1", b)]);
    expect(x.id).toBe(y.id);
    expect(await db.collection("learningAnalyses").countDocuments()).toBe(1);
    expect(await getAnalysis(db, "u2", x.id)).toBeNull();
    expect((await failure(analyze(db, "u2", body(rid)))).status).toBe(404);
    const reqId = randomUUID();
    const [d1, d2] = await Promise.all([createDraft(db, "u1", { analysisId: x.id, from: "resume", requestId: reqId }), createDraft(db, "u1", { analysisId: x.id, from: "resume", requestId: reqId })]);
    expect(d1.id).toBe(d2.id);
    expect((await failure(createDraft(db, "u2", { analysisId: x.id, from: "resume", requestId: randomUUID() }))).status).toBe(404);
    expect(await getDraft(db, "u2", d1.id)).toBeNull();
    const draft = await getDraft(db, "u1", d1.id);
    for (const call of [
      () => saveDraft(db, "u2", d1.id, { version: draft.version, content: draft.content }),
      () => recheck(db, "u2", d1.id, { requestId: randomUUID() }),
      () => undoApplied(db, "u2", d1.id, { version: draft.version, appliedId: "abcdef123456" }),
      () => compareAnalyses(db, "u2", x.id).then((r) => {
        if (r === null) throw Object.assign(new Error("nf"), { status: 404 });
      }),
    ]) {
      expect((await failure(call())).status).toBe(404);
    }
    expect(draftActionSchema.safeParse({ action: "apply", version: 1, analysisId: x.id, suggestionId: "abcdef123456", values: { $where: "1" } }).success).toBe(false);
  });

  it("real upload round trip: a built PDF is a readable résumé, a scanned one is explained", async () => {
    const pdf = resumePdf(importFromText(RESUME));
    const saved = await saveResume(db, "u1", { fileName: "built.pdf", bytes: pdf });
    expect(saved.chars).toBeGreaterThan(100);
    const blank = resumePdf({ contact: { name: "", email: "", phone: "", location: "", links: "" }, summary: "", skills: [], education: [], experience: [], projects: [] });
    const e = await failure(saveResume(db, "u1", { fileName: "scan.pdf", bytes: blank }));
    expect(e.code).toBe("unreadable");
    expect(e.message).toMatch(/text-based PDF|DOCX/);
  });
});
