// Isolated tests: in-memory MongoDB and résumé files generated in-test. Nothing here
// touches the live app.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import JSZip from "jszip";
import { randomUUID } from "node:crypto";
import { analyze, deleteAnalysis, getAnalysis, listAnalyses, practiceFor, saveResume, setUserKnows } from "@/lib/server/learning";
import { analyzeResume, requirementsFromJD, sectionize } from "@/lib/server/skill-analyzer";
import { detectType } from "@/lib/server/resume-text";
import { analyzeSchema } from "@/lib/server/schemas";

let server;
let client;
let db;
const COLS = ["resumes", "learningAnalyses", "quizzes", "quizAttempts", "dsaProblems", "dsaSubmissions"];

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await MongoClient.connect(server.getUri());
  db = client.db("learning-tests");
  await db.collection("resumes").createIndex({ userId: 1, sha256: 1 }, { unique: true });
  await db.collection("learningAnalyses").createIndex({ userId: 1, requestId: 1 }, { unique: true });
});

afterAll(async () => {
  await client?.close();
  await server?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

const RESUME = [
  "Test Student",
  "Summary",
  "Final-year student interested in backend systems.",
  "Technical Skills",
  "Python, SQL, Git, Docker, REST",
  "Projects",
  "Campus Library API: built a REST API in Python for book search",
  "Event Tracker: dashboard used by 300 students to register for campus events",
  "Experience",
  "Intern, Test Labs: wrote SQL reports and automated data cleaning scripts",
  "Education",
  "B.Tech Computer Science, Test University",
].join("\n");

// ---------- fixture builders (test-only) ----------
function pdfFrom(lines) {
  const esc = (s) => s.replace(/[\\()]/g, (m) => `\\${m}`);
  const content = `BT /F1 11 Tf 14 TL 50 780 Td ${lines.map((l) => `(${esc(l)}) Tj T*`).join(" ")} ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, "latin1");
}

async function docxFrom(lines) {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file("_rels/.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  const body = lines.map((l) => `<w:p><w:r><w:t xml:space="preserve">${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</w:t></w:r></w:p>`).join("");
  zip.file("word/document.xml", `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`);
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer" }));
}

async function failure(promise) {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  throw new Error("expected an error");
}

const TEST_JD = ["Requirements:", "REST APIs and SQL databases", "Authentication with JWT", "Nice to have:", "Docker and Kubernetes"].join("\n");
const req = (extra = {}) => analyzeSchema.parse({ resumeId: "0123456789abcdef01234567", opportunity: "job", role: "Backend Developer", jd: TEST_JD, requestId: randomUUID(), ...extra });

// ---------- analyzer ----------
describe("analyzer", () => {
  it("sections a résumé and classifies evidence against a role template", () => {
    const lines = sectionize(RESUME);
    expect(lines.find((l) => l.text.startsWith("Campus Library API")).section).toBe("projects");
    const r = analyzeResume({ resumeText: RESUME, role: "Backend Developer", opportunity: "job" });
    expect(r.source).toBe("template");
    expect(r.templateLabel).toBe("Backend Developer · Job");
    const byKey = Object.fromEntries(r.skills.map((s) => [s.key, s]));
    expect(byKey.rest.status).toBe("evidenced"); // in a project line
    expect(byKey.rest.excerpt).toContain("Campus Library API");
    expect(byKey.git.status).toBe("needs_evidence"); // only in skills list
    expect(byKey.auth.status).toBe("not_found");
    expect(byKey.auth.requirement).toContain("Backend Developer");
    // Required first.
    expect(r.skills.findIndex((s) => s.level === "preferred")).toBeGreaterThan(r.skills.findLastIndex((s) => s.level === "required"));
    expect(r.counts.evidenced + r.counts.needs_evidence + r.counts.not_found).toBe(r.skills.length);
    // Grounded API suggestion quotes the student's own line.
    expect(r.suggestions.some((s) => s.skill === "rest" && s.line.includes("Campus Library API"))).toBe(true);
  });

  it("uses the job description as primary source and separates required vs preferred", () => {
    const jd = "We are hiring a Data Analyst.\nRequirements:\nStrong SQL including joins\nExcel and dashboards in Power BI\nNice to have:\nPython\nStatistics knowledge";
    const fromJd = requirementsFromJD(jd);
    expect(fromJd.distinguished).toBe(true);
    const lvl = Object.fromEntries(fromJd.items.map((i) => [i.key, i.level]));
    expect(lvl.sql).toBe("required");
    expect(lvl["sql-joins"]).toBe("required");
    expect(lvl.python).toBe("preferred");
    const r = analyzeResume({ resumeText: RESUME, role: "Data Analyst", opportunity: "internship", jd });
    expect(r.source).toBe("job_description");
    expect(r.skills.find((s) => s.key === "sql-joins").requirement).toContain("joins");
  });

  it("requires a job description for roles without a template", () => {
    const e = (() => {
      try {
        analyzeResume({ resumeText: RESUME, role: "Quantum Gardener", opportunity: "job" });
      } catch (x) {
        return x;
      }
    })();
    expect(e.code).toBe("needs_jd");
  });
});

// ---------- files ----------
describe("résumé files", () => {
  it("extracts text from real PDF and DOCX files and dedupes the same upload", async () => {
    const pdf = pdfFrom(RESUME.split("\n"));
    const docx = await docxFrom(RESUME.split("\n"));
    expect(detectType(pdf)).toBe("pdf");
    expect(detectType(docx)).toBe("docx");
    const a = await saveResume(db, "u1", { fileName: "cv.pdf", bytes: pdf });
    const b = await saveResume(db, "u1", { fileName: "cv.docx", bytes: docx });
    expect(a.type).toBe("pdf");
    expect(b.type).toBe("docx");
    const stored = await db.collection("resumes").findOne({ _id: new ObjectId(a.id) });
    expect(stored.text).toContain("Campus Library API");
    expect((await saveResume(db, "u1", { fileName: "again.pdf", bytes: pdf })).id).toBe(a.id);
    expect(await db.collection("resumes").countDocuments()).toBe(2);
  });

  it("rejects renamed files and unreadable (image-only) PDFs with a clear fix", async () => {
    const fake = await failure(saveResume(db, "u1", { fileName: "cv.pdf", bytes: Buffer.from("just text pretending to be a pdf") }));
    expect(fake.status).toBe(415);
    const scan = await failure(saveResume(db, "u1", { fileName: "scan.pdf", bytes: pdfFrom([" "]) }));
    expect(scan.code).toBe("unreadable");
    expect(scan.message).toContain("text-based PDF");
    const big = await failure(saveResume(db, "u1", { fileName: "big.pdf", bytes: Buffer.alloc(6 * 1024 * 1024, 37) }));
    expect(big.status).toBe(413);
  });
});

// ---------- analyses ----------
describe("analyses", () => {
  async function resumeFor(user) {
    return (await saveResume(db, user, { fileName: "cv.pdf", bytes: pdfFrom(RESUME.split("\n")) })).id;
  }

  it("is idempotent per request, owner-only, deletable, and tracks 'I know this'", async () => {
    const resumeId = await resumeFor("u1");
    const body = req({ resumeId });
    const [a, b] = await Promise.all([analyze(db, "u1", body), analyze(db, "u1", body)]);
    expect(a.id).toBe(b.id);
    expect(await db.collection("learningAnalyses").countDocuments()).toBe(1);
    expect(await getAnalysis(db, "u2", a.id)).toBeNull(); // another student
    expect((await failure(deleteAnalysis(db, "u2", a.id))).status).toBe(404);
    expect((await failure(analyze(db, "u2", req({ resumeId })))).status).toBe(404); // can't use someone else's résumé
    await setUserKnows(db, "u1", a.id, "auth", true);
    expect((await getAnalysis(db, "u1", a.id)).skills.find((s) => s.key === "auth").userKnows).toBe(true);
    // Rerun = new request with an updated JD → a second saved report.
    await analyze(db, "u1", req({ resumeId, jd: "Requirements:\nKubernetes and Docker experience\nLinux administration" }));
    expect((await listAnalyses(db, "u1")).length).toBe(2);
    await deleteAnalysis(db, "u1", a.id);
    expect((await listAnalyses(db, "u1")).length).toBe(1);
  });

  it("records a failed analysis and succeeds on retry", async () => {
    const resumeId = await resumeFor("u1");
    const failed = await analyze(db, "u1", req({ resumeId }), {
      analyzer: () => {
        throw new Error("boom");
      },
    });
    expect(failed.status).toBe("failed");
    expect((await getAnalysis(db, "u1", failed.id)).error).toContain("try again");
    const retry = await analyze(db, "u1", req({ resumeId }));
    expect(retry.status).toBe("completed");
  });

  it("requires a job description (schema and server)", async () => {
    const resumeId = await resumeFor("u1");
    expect(analyzeSchema.safeParse({ resumeId, opportunity: "job", role: "Quantum Gardener", jd: "", requestId: randomUUID() }).success).toBe(false);
    expect((await failure(analyze(db, "u1", { resumeId, opportunity: "job", role: "Quantum Gardener", jd: "", requestId: randomUUID() }))).code).toBe("needs_jd");
  });
});

// ---------- practice ----------
describe("practice tracks", () => {
  it("matches published quizzes and DSA problems, shows progress, and reports no-match honestly", async () => {
    const now = new Date();
    const quiz = (await db.collection("quizzes").insertOne({ status: "published", title: "Auth basics", topic: "Authentication", tags: [], kind: "daily", questions: [{}, {}], durationMin: 5, opensAt: new Date(now - 3600e3), closesAt: new Date(+now + 3600e3) })).insertedId;
    await db.collection("quizzes").insertOne({ status: "draft", title: "Draft auth", topic: "Authentication", questions: [], durationMin: 5, opensAt: now, closesAt: now });
    const p1 = (await db.collection("dsaProblems").insertOne({ status: "published", title: "Two sum", topic: "Hashing", tags: ["hash map"], difficulty: "easy" })).insertedId;
    await db.collection("dsaProblems").insertOne({ status: "published", title: "LRU", topic: "Hashing", difficulty: "hard" });
    await db.collection("quizAttempts").insertOne({ userId: "u1", quizId: quiz, status: "submitted", score: 2, total: 2 });
    await db.collection("dsaSubmissions").insertOne({ userId: "u1", problemId: p1, kind: "submit", verdict: "accepted", createdAt: now });

    const analysis = {
      skills: [
        { key: "auth", label: "Authentication & authorization", level: "required", status: "not_found", why: "w", userKnows: false },
        { key: "hashing", label: "Hashing", level: "preferred", status: "needs_evidence", why: "w", userKnows: true },
        { key: "kubernetes", label: "Kubernetes", level: "preferred", status: "not_found", why: "w", userKnows: false },
        { key: "rest", label: "REST APIs", level: "required", status: "evidenced", why: "w", userKnows: false },
      ],
    };
    const tracks = await practiceFor(db, "u1", analysis);
    expect(tracks.map((t) => t.key)).toEqual(["auth", "hashing", "kubernetes"]); // evidenced skills need no track
    const auth = tracks[0];
    expect(auth.items).toHaveLength(1); // draft quiz excluded
    expect(auth.items[0]).toMatchObject({ type: "quiz", done: true, result: "2/2", href: `/quizzes/${quiz}/review` });
    const hashing = tracks[1];
    expect(hashing.mode).toBe("document");
    expect(hashing.items.map((i) => i.title)).toEqual(["Two sum", "LRU"]);
    expect(hashing.items[0]).toMatchObject({ done: true, result: "Solved" });
    expect(hashing.next.title).toBe("LRU");
    expect(tracks[2].items).toEqual([]); // no published practice → empty state in UI
    // Other students' attempts never show as mine.
    expect((await practiceFor(db, "u2", analysis))[0].items[0].done).toBe(false);
  });
});
