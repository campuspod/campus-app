import "server-only";
import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";
import { baselineKey, recommend, scoreResume } from "./ats-score";
import { detectType, extractText, resumeMaxBytes, ResumeFileError } from "./resume-text";
import { skillByKey, skillsInText } from "@/lib/shared/skills";

export class LearningError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const err = (s, c, m) => new LearningError(s, c, m);
const NOT_FOUND = () => err(404, "not_found", "This analysis doesn't exist.");

function oid(id, nf = NOT_FOUND) {
  if (!ObjectId.isValid(String(id))) throw nf();
  return new ObjectId(String(id));
}

export function analyzerReady() {
  const v = (process.env.LEARNING_ANALYZER || "builtin").toLowerCase();
  return v === "builtin";
}

// ---------------- résumés ----------------

/** Validate bytes, extract text, store text only (owner-scoped). Same file twice → same record. */
export async function saveResume(db, userId, { fileName, bytes }) {
  if (bytes.length > resumeMaxBytes()) throw new ResumeFileError(413, "too_large", `Résumé files must be under ${Math.round(resumeMaxBytes() / 1048576)} MB.`);
  if (!bytes.length) throw new ResumeFileError(400, "empty", "That file is empty.");
  const type = detectType(bytes);
  if (type !== "pdf" && type !== "docx") throw new ResumeFileError(415, "unsupported_type", "Upload a PDF or DOCX file. Other formats (including renamed files) aren't accepted.");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const existing = await db.collection("resumes").findOne({ userId: String(userId), sha256 }, { projection: { text: 0 } });
  if (existing) return resumeView(existing);
  const text = await extractText(bytes, type);
  const doc = {
    userId: String(userId),
    fileName: String(fileName || `resume.${type}`).replace(/[^\w.\- ()]/g, "_").slice(0, 120),
    type,
    size: bytes.length,
    sha256,
    text,
    chars: text.length,
    createdAt: new Date(),
  };
  try {
    const { insertedId } = await db.collection("resumes").insertOne(doc);
    return resumeView({ ...doc, _id: insertedId });
  } catch (e) {
    if (e?.code === 11000) return resumeView(await db.collection("resumes").findOne({ userId: String(userId), sha256 }, { projection: { text: 0 } }));
    throw e;
  }
}

function resumeView(r) {
  return {
    id: String(r._id),
    fileName: r.source === "built" ? `Built résumé v${r.version}` : r.fileName,
    type: r.type,
    size: r.size,
    chars: r.chars,
    source: r.source || "upload",
    version: r.version || null,
    createdAt: r.createdAt.toISOString(),
  };
}

export async function listResumes(db, userId) {
  const docs = await db.collection("resumes").find({ userId: String(userId) }, { projection: { text: 0 } }).sort({ createdAt: -1 }).limit(20).toArray();
  return docs.map(resumeView);
}

export async function deleteResume(db, userId, id) {
  const res = await db.collection("resumes").deleteOne({ _id: oid(id, () => err(404, "not_found", "Résumé not found.")), userId: String(userId) });
  if (res.deletedCount !== 1) throw err(404, "not_found", "Résumé not found.");
}

// ---------------- analyses ----------------

/**
 * Run (or return the existing) analysis for this request. requestId makes repeated
 * clicks idempotent. Scores with the versioned ATS estimate (ats-score.js).
 * Analyzer failures are stored as "failed" so the student can retry.
 */
export async function analyze(db, userId, { resumeId, opportunity, role, jd, requestId, parentId = null, draftId = null }, opts = {}) {
  userId = String(userId);
  const col = db.collection("learningAnalyses");
  const prior = await col.findOne({ userId, requestId });
  if (prior) return { id: String(prior._id), status: prior.status, reused: true };
  if (!jd || jd.trim().length < 40) throw err(422, "needs_jd", "Paste the job description (at least a few lines) so the score is based on this job's requirements.");
  const resume = await db.collection("resumes").findOne({ _id: oid(resumeId, () => err(404, "not_found", "Résumé not found.")), userId });
  if (!resume) throw err(404, "not_found", "Résumé not found. Upload it again.");
  const now = new Date();
  const target = { opportunity, role: role.trim(), jd: jd.trim() };
  const key = baselineKey(target);
  // The first analysis for this exact job (same role, JD and scoring version) is the comparison baseline.
  const baseline = await col.findOne({ userId, baselineKey: key, status: "completed" }, { sort: { createdAt: 1 }, projection: { _id: 1 } });
  const base = {
    userId,
    requestId,
    resumeId: resume._id,
    resumeName: resume.source === "built" ? `Built résumé v${resume.version}` : resume.fileName,
    target,
    baselineKey: key,
    baselineId: baseline?._id || null,
    parentId: parentId ? oid(parentId) : null,
    draftId: draftId ? oid(draftId) : null,
    createdAt: now,
    updatedAt: now,
  };
  let result;
  try {
    result = (opts.analyzer || scoreResume)({ resumeText: resume.text, role: target.role, opportunity, jd: target.jd });
  } catch (e) {
    if (e?.code === "jd_unrecognized") throw err(422, e.code, e.message);
    const failed = { ...base, status: "failed", error: "The analysis didn't finish. Your inputs are saved — try again." };
    try {
      const { insertedId } = await col.insertOne(failed);
      return { id: String(insertedId), status: "failed" };
    } catch (dup) {
      if (dup?.code === 11000) return { id: String((await col.findOne({ userId, requestId }))._id), status: "failed", reused: true };
      throw dup;
    }
  }
  const skills = result.skills.map((s) => ({
    key: s.key,
    label: s.label,
    kind: s.kind,
    level: s.level,
    status: s.status,
    excerpt: s.evidence?.text || null,
    excerptSection: s.evidence?.section || null,
    evidenceTerm: s.evidence?.term || null,
    requirement: s.jdExcerpt,
    jdTerm: s.jdTerm,
    why: whyFor(s.key, target.role),
    userKnows: false,
  }));
  const counts = { evidenced: 0, needs_evidence: 0, not_found: 0 };
  for (const s of skills) counts[s.status] += 1;
  const doc = {
    ...base,
    status: "completed",
    source: "job_description",
    distinguished: result.details.structured,
    score: { version: result.version, total: result.total, parts: result.parts, details: result.details },
    skills,
    counts,
    recommendations: recommend({ skills: result.skills, lines: result.lines, role: target.role }),
    suggestions: [],
  };
  try {
    const { insertedId } = await col.insertOne(doc);
    if (!doc.baselineId) await col.updateOne({ _id: insertedId }, { $set: { baselineId: insertedId } });
    return { id: String(insertedId), status: "completed" };
  } catch (e) {
    // A concurrent duplicate click won the unique {userId, requestId} index.
    if (e?.code === 11000) return { id: String((await col.findOne({ userId, requestId }))._id), status: "completed", reused: true };
    throw e;
  }
}

function whyFor(key, role) {
  const s = skillByKey(key);
  if (s.kind === "dsa") return `${role} interviews test ${s.label.toLowerCase()}.`;
  if (s.kind === "knowledge") return `Understanding ${s.label} is expected for ${role} work.`;
  return `${role} work uses ${s.label} day to day.`;
}

export async function listAnalyses(db, userId) {
  const docs = await db
    .collection("learningAnalyses")
    .find({ userId: String(userId) }, { projection: { skills: 0, suggestions: 0, recommendations: 0, "score.details": 0, "target.jd": 0 } })
    .sort({ createdAt: -1 })
    .limit(30)
    .toArray();
  return docs.map((d) => ({
    id: String(d._id),
    status: d.status,
    role: d.target.role,
    opportunity: d.target.opportunity,
    source: d.source || null,
    counts: d.counts || null,
    score: d.score ? { total: d.score.total, version: d.score.version } : null,
    baselineId: d.baselineId ? String(d.baselineId) : null,
    parentId: d.parentId ? String(d.parentId) : null,
    resumeName: d.resumeName,
    createdAt: d.createdAt.toISOString(),
  }));
}

/** Owner-only. Another student's id → 404 (same as missing). */
export async function getAnalysis(db, userId, id) {
  if (!ObjectId.isValid(String(id))) return null;
  const d = await db.collection("learningAnalyses").findOne({ _id: new ObjectId(String(id)), userId: String(userId) });
  if (!d) return null;
  return {
    id: String(d._id),
    status: d.status,
    error: d.error || null,
    resumeId: String(d.resumeId),
    resumeName: d.resumeName,
    target: d.target,
    source: d.source || null,
    distinguished: d.distinguished ?? true,
    skills: d.skills || [],
    counts: d.counts || null,
    suggestions: d.suggestions || [],
    score: d.score || null,
    recommendations: d.recommendations || [],
    baselineKey: d.baselineKey || null,
    baselineId: d.baselineId ? String(d.baselineId) : null,
    parentId: d.parentId ? String(d.parentId) : null,
    draftId: d.draftId ? String(d.draftId) : null,
    createdAt: d.createdAt.toISOString(),
  };
}

export async function deleteAnalysis(db, userId, id) {
  const res = await db.collection("learningAnalyses").deleteOne({ _id: oid(id), userId: String(userId) });
  if (res.deletedCount !== 1) throw NOT_FOUND();
}

export async function setUserKnows(db, userId, id, skillKey, value) {
  const res = await db
    .collection("learningAnalyses")
    .updateOne({ _id: oid(id), userId: String(userId), "skills.key": skillKey }, { $set: { "skills.$.userKnows": Boolean(value), updatedAt: new Date() } });
  if (res.matchedCount !== 1) throw NOT_FOUND();
}

// ---------------- practice ----------------

const DIFF_ORDER = { easy: 0, medium: 1, hard: 2 };
const BROAD_DSA = new Set(["data-structures", "algorithms"]);

function contentSkills(item) {
  return new Set(skillsInText([item.topic, item.title, ...(item.tags || [])].join(" | ")));
}

/**
 * Practice tracks for every gap (and for "I know this" skills, as optional
 * practice). Reuses published Quiz Hub quizzes and Company DSA problems and the
 * student's existing attempts/submissions for progress.
 */
export async function practiceFor(db, userId, analysis, now = new Date()) {
  userId = String(userId);
  const gaps = analysis.skills.filter((s) => s.status !== "evidenced");
  if (!gaps.length) return [];
  const [quizzes, problems] = await Promise.all([
    db.collection("quizzes").find({ status: "published", closesAt: { $gt: now }, opensAt: { $lte: now } }, { projection: { title: 1, topic: 1, tags: 1, kind: 1, questions: 1, durationMin: 1, closesAt: 1 } }).toArray(),
    db.collection("dsaProblems").find({ status: "published" }, { projection: { title: 1, topic: 1, tags: 1, difficulty: 1 } }).toArray(),
  ]);
  const quizSkills = quizzes.map((q) => [q, contentSkills(q)]);
  const dsaSkills = problems.map((p) => [p, contentSkills(p)]);
  const [attempts, subs] = await Promise.all([
    db.collection("quizAttempts").find({ userId, quizId: { $in: quizzes.map((q) => q._id) } }, { projection: { quizId: 1, status: 1, score: 1, total: 1 } }).toArray(),
    db.collection("dsaSubmissions").aggregate([
      { $match: { userId, problemId: { $in: problems.map((p) => p._id) } } },
      { $group: { _id: "$problemId", attempts: { $sum: 1 }, accepted: { $max: { $cond: [{ $and: [{ $eq: ["$kind", "submit"] }, { $eq: ["$verdict", "accepted"] }] }, 1, 0] } } } },
    ]).toArray(),
  ]);
  const attemptByQuiz = new Map(attempts.map((a) => [String(a.quizId), a]));
  const subByProblem = new Map(subs.map((s) => [String(s._id), s]));

  return gaps.map((s) => {
    const meta = skillByKey(s.key);
    const quizItems = quizSkills
      .filter(([, set]) => set.has(s.key))
      .map(([q]) => {
        const a = attemptByQuiz.get(String(q._id));
        return {
          type: "quiz",
          id: String(q._id),
          title: q.title,
          detail: `${q.kind === "weekly" ? "Weekly" : "Daily"} quiz · ${q.questions.length} questions · ${q.durationMin} min`,
          href: a?.status === "submitted" ? `/quizzes/${q._id}/review` : `/quizzes/${q._id}`,
          done: a?.status === "submitted",
          result: a?.status === "submitted" ? `${a.score}/${a.total}` : a ? "In progress" : null,
        };
      });
    const wantsDsa = meta.kind === "dsa" || s.key === "complexity";
    const dsaItems = dsaSkills
      .filter(([, set]) => set.has(s.key) || (wantsDsa && BROAD_DSA.has(s.key)))
      .map(([p]) => {
        const sub = subByProblem.get(String(p._id));
        return {
          type: "dsa",
          id: String(p._id),
          title: p.title,
          detail: `Company DSA · ${p.difficulty[0].toUpperCase()}${p.difficulty.slice(1)} · ${p.topic}`,
          difficulty: p.difficulty,
          href: `/dsa/${p._id}`,
          done: Boolean(sub?.accepted),
          result: sub ? (sub.accepted ? "Solved" : `${sub.attempts} ${sub.attempts === 1 ? "attempt" : "attempts"}`) : null,
        };
      })
      // Not found → start easy; needs stronger evidence → medium first.
      .sort((a, b) => {
        const start = s.status === "not_found" ? 0 : 1;
        return Math.abs(DIFF_ORDER[a.difficulty] - start) - Math.abs(DIFF_ORDER[b.difficulty] - start);
      })
      .slice(0, 4);
    const items = [...quizItems.slice(0, 3), ...dsaItems];
    const next = items.find((i) => !i.done) || null;
    return {
      key: s.key,
      label: s.label,
      level: s.level,
      status: s.status,
      userKnows: s.userKnows,
      why: s.why,
      mode: s.userKnows ? "document" : meta.kind === "dsa" ? "dsa" : meta.kind === "knowledge" ? "concept" : "applied",
      items,
      next,
      progress: { done: items.filter((i) => i.done).length, started: items.filter((i) => i.result).length, total: items.length },
    };
  });
}
