import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { fillBlanks } from "./ats-score";
import { sectionize } from "./skill-analyzer";
import { analyze, LearningError } from "./learning";
import { skillByKey } from "@/lib/shared/skills";

/**
 * Build my résumé (F15 redesign). Drafts, applied suggestions, truthful evidence,
 * saved versions, recheck and comparison. Owner-only: every query filters by userId.
 */

const err = (s, c, m) => new LearningError(s, c, m);
const NF = (what = "This draft") => () => err(404, "not_found", `${what} doesn't exist.`);
const drafts = (db) => db.collection("resumeDrafts");
const newId = () => randomBytes(6).toString("hex");
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const norm = (s) => clean(s).toLowerCase().replace(/[.\s]+$/, "");

function oid(id, nf) {
  if (typeof id !== "string" || !ObjectId.isValid(id)) throw nf();
  return new ObjectId(id);
}

export const EMPTY_CONTENT = () => ({
  contact: { name: "", email: "", phone: "", location: "", links: "" },
  summary: "",
  skills: [],
  education: [],
  experience: [],
  projects: [],
});

// ---------------- import ----------------

/** Editable starting point from résumé text: sections as the analyzer reads them, for the student to tidy. */
export function importFromText(text) {
  const c = EMPTY_CONTENT();
  const head = String(text || "")
    .split(/\r?\n/)
    .map(clean)
    .filter(Boolean)
    .slice(0, 6);
  const all = head.join(" ");
  c.contact.email = (all.match(/[^\s@|,;]+@[^\s@|,;]+\.[a-z]{2,}/i) || [""])[0];
  c.contact.phone = (all.match(/\+?\d[\d\s-]{8,}\d/) || [""])[0].trim();
  const nameLine = head.find((l) => l.length <= 40 && !/[@\d]/.test(l) && !/^(summary|skills|education|experience|projects)/i.test(l));
  c.contact.name = nameLine || "";
  const lines = sectionize(text);
  c.summary = lines.filter((l) => l.section === "summary").map((l) => l.text).join(" ").slice(0, 600);
  const skills = lines
    .filter((l) => l.section === "skills")
    .flatMap((l) => l.text.replace(/^[^:]{1,30}:\s*/, "").split(/[,|;]/))
    .map(clean)
    .filter((x) => x && x.length <= 40);
  c.skills = [...new Map(skills.map((s) => [s.toLowerCase(), s])).values()].slice(0, 40);
  c.education = lines
    .filter((l) => l.section === "education")
    .slice(0, 4)
    .map((l) => ({ school: l.text.slice(0, 120), degree: "", dates: "", details: "" }));
  const bullets = (section) =>
    lines
      .filter((l) => l.section === section)
      .map((l) => l.text.slice(0, 300))
      .slice(0, 12);
  const exp = bullets("experience");
  if (exp.length) c.experience = [{ title: "Experience", org: "", dates: "", bullets: exp }];
  const proj = bullets("projects");
  if (proj.length) c.projects = [{ name: "Projects", tech: "", link: "", bullets: proj }];
  return c;
}

async function importFromProfile(db, userId) {
  const c = EMPTY_CONTENT();
  const [profile, user] = await Promise.all([
    db.collection("profiles").findOne({ _id: userId }),
    ObjectId.isValid(userId) ? db.collection("user").findOne({ _id: new ObjectId(userId) }, { projection: { name: 1, email: 1, collegeId: 1 } }) : null,
  ]);
  const college = user?.collegeId && ObjectId.isValid(user.collegeId) ? await db.collection("colleges").findOne({ _id: new ObjectId(user.collegeId) }, { projection: { name: 1 } }) : null;
  c.contact.name = profile?.name || user?.name || "";
  c.contact.email = user?.email || "";
  c.contact.location = profile?.city || "";
  c.contact.links = [profile?.github, profile?.linkedin].filter(Boolean).join(" | ");
  c.summary = profile?.about || "";
  c.skills = (profile?.skills || []).slice(0, 40);
  if (college || profile?.program) c.education = [{ school: college?.name || "", degree: profile?.program || "", dates: profile?.gradYear ? String(profile.gradYear) : "", details: "" }];
  c.projects = (profile?.projects || []).slice(0, 6).map((p) => ({ name: p.title, tech: "", link: p.link || "", bullets: p.description ? [p.description] : [] }));
  return c;
}

// ---------------- text rendering ----------------

/** Plain text of the résumé (what the ATS estimate reads, and the PDF's content). */
export function draftToText(c) {
  const out = [];
  if (c.contact.name) out.push(c.contact.name);
  const contact = [c.contact.email, c.contact.phone, c.contact.location, c.contact.links].map(clean).filter(Boolean).join(" | ");
  if (contact) out.push(contact);
  if (clean(c.summary)) out.push("", "SUMMARY", clean(c.summary));
  if (c.skills.length) out.push("", "SKILLS", c.skills.map(clean).filter(Boolean).join(", "));
  if (c.education.length) {
    out.push("", "EDUCATION");
    for (const e of c.education) {
      out.push([clean(e.school), clean(e.degree)].filter(Boolean).join(" — ") + (clean(e.dates) ? ` (${clean(e.dates)})` : ""));
      if (clean(e.details)) out.push(clean(e.details));
    }
  }
  if (c.experience.length) {
    out.push("", "EXPERIENCE");
    for (const x of c.experience) {
      out.push([clean(x.title), clean(x.org)].filter(Boolean).join(" — ") + (clean(x.dates) ? ` (${clean(x.dates)})` : ""));
      for (const b of x.bullets.map(clean).filter(Boolean)) out.push(`• ${b}`);
    }
  }
  if (c.projects.length) {
    out.push("", "PROJECTS");
    for (const p of c.projects) {
      out.push([clean(p.name), clean(p.tech)].filter(Boolean).join(" — ") + (clean(p.link) ? ` (${clean(p.link)})` : ""));
      for (const b of p.bullets.map(clean).filter(Boolean)) out.push(`• ${b}`);
    }
  }
  return out.join("\n").trim();
}

// ---------------- drafts ----------------

function draftView(d) {
  return {
    id: String(d._id),
    analysisId: String(d.analysisId),
    baselineId: d.baselineId ? String(d.baselineId) : null,
    content: d.content,
    applied: d.applied || [],
    version: d.version,
    savedVersions: (d.savedVersions || []).map((v) => ({ resumeId: String(v.resumeId), version: v.version, at: v.at.toISOString() })),
    dirty: Boolean(d.dirty),
    updatedAt: d.updatedAt.toISOString(),
  };
}

async function ownedAnalysis(db, userId, analysisId) {
  const a = await db.collection("learningAnalyses").findOne({ _id: oid(analysisId, NF("This report")), userId: String(userId), status: "completed" });
  if (!a) throw NF("This report")();
  return a;
}

/** One draft per report and request (repeat clicks return the same draft). */
export async function createDraft(db, userId, { analysisId, from, requestId }) {
  userId = String(userId);
  const prior = await drafts(db).findOne({ userId, requestId });
  if (prior) return { id: String(prior._id), reused: true };
  const a = await ownedAnalysis(db, userId, analysisId);
  let content;
  if (from === "profile") content = await importFromProfile(db, userId);
  else {
    const resume = await db.collection("resumes").findOne({ _id: a.resumeId, userId });
    if (!resume) throw err(404, "not_found", "That résumé was deleted. Start from your profile instead.");
    content = resume.draftId ? (await drafts(db).findOne({ _id: resume.draftId, userId }))?.content || importFromText(resume.text) : importFromText(resume.text);
  }
  const now = new Date();
  try {
    const { insertedId } = await drafts(db).insertOne({ userId, requestId, analysisId: a._id, baselineId: a.baselineId || a._id, content, applied: [], version: 1, savedVersions: [], dirty: true, createdAt: now, updatedAt: now });
    return { id: String(insertedId), reused: false };
  } catch (e) {
    if (e?.code === 11000) return { id: String((await drafts(db).findOne({ userId, requestId }))._id), reused: true };
    throw e;
  }
}

export async function getDraft(db, userId, id) {
  if (typeof id !== "string" || !ObjectId.isValid(id)) return null;
  const d = await drafts(db).findOne({ _id: new ObjectId(id), userId: String(userId) });
  return d ? draftView(d) : null;
}

async function ownedDraft(db, userId, id) {
  const d = await drafts(db).findOne({ _id: oid(id, NF()), userId: String(userId) });
  if (!d) throw NF()();
  return d;
}

async function writeDraft(db, d, set, push) {
  const res = await drafts(db).updateOne(
    { _id: d._id, userId: d.userId, version: d.version },
    { $set: { ...set, dirty: true, updatedAt: new Date() }, $inc: { version: 1 }, ...(push ? { $push: push } : {}) },
  );
  if (res.modifiedCount !== 1) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
}

function sectionKey(label) {
  return { Experience: "experience", Projects: "projects", Achievements: "projects", Summary: "summary", Skills: "skills" }[label] || "projects";
}

/** Replace a bullet equal to `before`, or add `after` to the section. Returns where it went. */
function placeBullet(content, sectionLabel, before, after) {
  const key = sectionKey(sectionLabel) === "experience" ? "experience" : "projects";
  for (const k of [key, key === "projects" ? "experience" : "projects"]) {
    for (const item of content[k]) {
      const i = before ? item.bullets.findIndex((b) => norm(b) === norm(before)) : -1;
      if (i >= 0) {
        item.bullets[i] = after;
        return { section: k, replaced: true };
      }
    }
  }
  if (!content[key].length) content[key].push(key === "projects" ? { name: "Additional projects", tech: "", link: "", bullets: [] } : { title: "Experience", org: "", dates: "", bullets: [] });
  content[key][0].bullets.push(after);
  return { section: key, replaced: false };
}

function addSkill(content, term, replaceTerm) {
  const i = replaceTerm ? content.skills.findIndex((s) => s.toLowerCase() === replaceTerm.toLowerCase()) : -1;
  if (i >= 0) content.skills[i] = term;
  else if (!content.skills.some((s) => s.toLowerCase() === term.toLowerCase())) content.skills.push(term);
}

/** Apply one recommendation (blanks filled by the student) to the draft. */
export async function applySuggestion(db, userId, draftId, { version, analysisId, suggestionId, values }) {
  const d = await ownedDraft(db, userId, draftId);
  // Apply merges on the server; without a version it applies to the current one.
  if (version !== undefined && d.version !== version) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
  const a = await ownedAnalysis(db, userId, analysisId);
  const rec = (a.recommendations || []).find((r) => r.id === suggestionId);
  if (!rec) throw err(404, "not_found", "That suggestion isn't in this report.");
  if ((d.applied || []).some((x) => x.refId === rec.id)) return { ok: true, already: true };
  const filled = fillBlanks(rec.suggested, values);
  if (!filled.ok) throw err(422, "needs_facts", `Fill in: ${filled.missing.map((m) => m.label).join(", ")}. Only add facts that are true.`);
  const content = structuredClone(d.content);
  let before = rec.current || "";
  let after = filled.text;
  let section;
  if (rec.kind === "skills_add" || rec.kind === "exact_term") {
    addSkill(content, rec.add, rec.replaceTerm);
    section = "skills";
    before = rec.replaceTerm || "";
    after = rec.add;
  } else if (rec.kind === "summary") {
    before = content.summary;
    content.summary = after;
    section = "summary";
  } else {
    section = placeBullet(content, rec.section, rec.kind === "metric" || rec.kind === "api_detail" ? rec.current : null, after).section;
    if (rec.kind !== "metric" && rec.kind !== "api_detail") before = "";
    const sk = rec.skill && skillByKey(rec.skill);
    if (sk && (rec.kind === "missing_required" || rec.kind.startsWith("weak"))) addSkill(content, sk.label);
  }
  const entry = { id: newId(), kind: "suggestion", refId: rec.id, analysisId: String(a._id), recKind: rec.kind, skill: rec.skill || null, section, before, after, at: new Date() };
  await writeDraft(db, d, { content }, { applied: entry });
  return { ok: true, applied: entry.id };
}

/** Undo one applied change (bullet, skill or summary) without touching later edits. */
export async function undoApplied(db, userId, draftId, { version, appliedId }) {
  const d = await ownedDraft(db, userId, draftId);
  if (d.version !== version) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
  const entry = (d.applied || []).find((x) => x.id === appliedId);
  if (!entry) throw err(404, "not_found", "That change isn't in this draft.");
  const content = structuredClone(d.content);
  if (entry.section === "skills") {
    const i = content.skills.findIndex((s) => s.toLowerCase() === entry.after.toLowerCase());
    if (i >= 0) entry.before ? (content.skills[i] = entry.before) : content.skills.splice(i, 1);
  } else if (entry.section === "summary") {
    if (norm(content.summary) === norm(entry.after)) content.summary = entry.before;
  } else {
    for (const item of content[entry.section] || []) {
      const i = item.bullets.findIndex((b) => norm(b) === norm(entry.after));
      if (i >= 0) {
        entry.before ? (item.bullets[i] = entry.before) : item.bullets.splice(i, 1);
        break;
      }
    }
  }
  const res = await drafts(db).updateOne(
    { _id: d._id, userId: d.userId, version },
    { $set: { content, dirty: true, updatedAt: new Date() }, $pull: { applied: { id: appliedId } }, $inc: { version: 1 } },
  );
  if (!res.modifiedCount) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
  return { ok: true };
}

// ---------------- truthful evidence ----------------

/** Bullet from the student's own answers only. */
export function evidenceBullet(f) {
  const tools = clean(f.tools);
  const outcome = clean(f.outcome);
  return `${clean(f.what).replace(/[.\s]+$/, "")}${tools ? ` using ${tools}` : ""}${outcome ? `, ${outcome.replace(/[.\s]+$/, "")}` : ""}.`;
}

export async function createEvidence(db, userId, { skill, source, fields }) {
  if (!skillByKey(skill)) throw err(400, "validation_failed", "Unknown skill.");
  const doc = { userId: String(userId), skill, source, fields, bullet: evidenceBullet(fields), createdAt: new Date() };
  const { insertedId } = await db.collection("resumeEvidence").insertOne(doc);
  return { id: String(insertedId), bullet: doc.bullet };
}

export async function listEvidence(db, userId) {
  const docs = await db.collection("resumeEvidence").find({ userId: String(userId) }).sort({ createdAt: -1 }).limit(50).toArray();
  return docs.map((e) => ({ id: String(e._id), skill: e.skill, skillLabel: skillByKey(e.skill)?.label || e.skill, source: e.source, fields: e.fields, bullet: e.bullet, createdAt: e.createdAt.toISOString() }));
}

export async function applyEvidence(db, userId, draftId, { version, evidenceId }) {
  const d = await ownedDraft(db, userId, draftId);
  if (version !== undefined && d.version !== version) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
  const ev = await db.collection("resumeEvidence").findOne({ _id: oid(evidenceId, NF("That evidence")), userId: String(userId) });
  if (!ev) throw NF("That evidence")();
  if ((d.applied || []).some((x) => x.refId === String(ev._id))) return { ok: true, already: true };
  const content = structuredClone(d.content);
  const key = ev.fields.kind === "experience" ? "experience" : "projects";
  const where = clean(ev.fields.where);
  let item = content[key].find((x) => norm(key === "projects" ? x.name : x.org || x.title) === norm(where));
  if (!item) {
    item = key === "projects" ? { name: where, tech: clean(ev.fields.tools), link: ev.fields.link || "", bullets: [] } : { title: where, org: "", dates: "", bullets: [] };
    content[key].push(item);
  }
  item.bullets.push(ev.bullet);
  addSkill(content, skillByKey(ev.skill).label);
  const entry = { id: newId(), kind: "evidence", refId: String(ev._id), skill: ev.skill, section: key, before: "", after: ev.bullet, at: new Date() };
  await writeDraft(db, d, { content }, { applied: entry });
  return { ok: true, applied: entry.id };
}

// ---------------- save, recheck, compare ----------------

export async function saveDraft(db, userId, draftId, { version, content }) {
  const d = await ownedDraft(db, userId, draftId);
  if (d.version !== version) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
  const text = draftToText(content);
  if (text.replace(/\s/g, "").length < 80) throw err(422, "too_short", "Add more to your résumé before saving — at least a few lines.");
  const sha256 = createHash("sha256").update(text).digest("hex");
  const resumes = db.collection("resumes");
  let resume = await resumes.findOne({ userId: d.userId, sha256 });
  if (!resume) {
    const n = (d.savedVersions || []).length + 1;
    const doc = { userId: d.userId, source: "built", draftId: d._id, version: n, fileName: `Built résumé v${n}`, type: "built", size: Buffer.byteLength(text), sha256, text, chars: text.length, createdAt: new Date() };
    try {
      const { insertedId } = await resumes.insertOne(doc);
      resume = { ...doc, _id: insertedId };
    } catch (e) {
      if (e?.code !== 11000) throw e;
      resume = await resumes.findOne({ userId: d.userId, sha256 });
    }
  }
  const already = (d.savedVersions || []).some((v) => String(v.resumeId) === String(resume._id));
  const res = await drafts(db).updateOne(
    { _id: d._id, version },
    {
      $set: { content, dirty: false, updatedAt: new Date() },
      $inc: { version: 1 },
      ...(already ? {} : { $push: { savedVersions: { resumeId: resume._id, version: resume.version || 1, at: new Date() } } }),
    },
  );
  if (!res.modifiedCount) throw err(409, "stale", "This draft changed in another tab. Reload to see the latest version.");
  return { ok: true, resumeId: String(resume._id), version: resume.version || 1 };
}

/** Score the latest saved version against the SAME job as the report the draft came from. */
export async function recheck(db, userId, draftId, { requestId }) {
  const d = await ownedDraft(db, userId, draftId);
  if (d.dirty || !(d.savedVersions || []).length) throw err(409, "unsaved", "Save your résumé first, then recheck.");
  const from = await ownedAnalysis(db, userId, String(d.analysisId));
  const latest = d.savedVersions.at(-1);
  return analyze(db, userId, { resumeId: String(latest.resumeId), opportunity: from.target.opportunity, role: from.target.role, jd: from.target.jd, requestId, parentId: String(from._id), draftId: String(d._id) });
}

const STATUS_RANK = { not_found: 0, needs_evidence: 1, evidenced: 2 };

/** Before/after for a recheck. Same job and scoring version only. */
export async function compareAnalyses(db, userId, afterId) {
  const col = db.collection("learningAnalyses");
  const after = await col.findOne({ _id: oid(afterId, NF("This comparison")), userId: String(userId), status: "completed" });
  if (!after?.parentId) return null;
  const before = await col.findOne({ _id: after.parentId, userId: String(userId), status: "completed" });
  if (!before || !before.score || !after.score) return null;
  if (before.baselineKey !== after.baselineKey || before.score.version !== after.score.version) {
    throw err(409, "different_job", "These reports are for different jobs or scoring versions, so they can't be compared.");
  }
  const draft = after.draftId ? await drafts(db).findOne({ _id: after.draftId, userId: String(userId) }) : null;
  const applied = draft?.applied || [];
  const beforeBy = new Map(before.skills.map((s) => [s.key, s]));
  const changes = after.skills.map((s) => {
    const b = beforeBy.get(s.key);
    return {
      key: s.key,
      label: s.label,
      level: s.level,
      before: b?.status || "not_found",
      after: s.status,
      direction: Math.sign(STATUS_RANK[s.status] - STATUS_RANK[b?.status || "not_found"]),
      evidence: s.excerpt,
      edits: applied.filter((x) => x.skill === s.key).map((x) => ({ id: x.id, kind: x.recKind || x.kind, after: x.after })),
    };
  });
  const parts = Object.fromEntries(
    Object.entries(after.score.parts).map(([k, p]) => [k, { label: p.label, max: p.max, before: before.score.parts[k].points, after: p.points, delta: Math.round((p.points - before.score.parts[k].points) * 10) / 10 }]),
  );
  const generalEdits = applied
    .filter((x) => !x.skill)
    .map((x) => ({ id: x.id, kind: x.recKind || x.kind, after: x.after, affects: x.recKind === "summary" ? "experience (role keywords)" : x.recKind === "metric" ? "experience (measurable results)" : "readability" }));
  return {
    role: after.target.role,
    opportunity: after.target.opportunity,
    before: { id: String(before._id), total: before.score.total, resumeName: before.resumeName, createdAt: before.createdAt.toISOString() },
    after: { id: String(after._id), total: after.score.total, resumeName: after.resumeName, createdAt: after.createdAt.toISOString() },
    delta: after.score.total - before.score.total,
    parts,
    improved: changes.filter((c) => c.direction > 0),
    worse: changes.filter((c) => c.direction < 0),
    remaining: changes.filter((c) => c.after !== "evidenced"),
    generalEdits,
    draftId: draft ? String(draft._id) : null,
  };
}

/** The student's most recent draft built from this report (to continue it). */
export async function latestDraftFor(db, userId, analysisId) {
  if (typeof analysisId !== "string" || !ObjectId.isValid(analysisId)) return null;
  const d = await drafts(db).findOne({ userId: String(userId), analysisId: new ObjectId(analysisId) }, { sort: { updatedAt: -1 } });
  return d ? draftView(d) : null;
}

/** Rechecks made from this draft (newest first). */
export async function rechecksFor(db, userId, draftId) {
  if (typeof draftId !== "string" || !ObjectId.isValid(draftId)) return [];
  const docs = await db
    .collection("learningAnalyses")
    .find({ userId: String(userId), draftId: new ObjectId(draftId), status: "completed" }, { projection: { resumeName: 1, "score.total": 1, createdAt: 1 } })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();
  return docs.map((d) => ({ id: String(d._id), resumeName: d.resumeName, total: d.score?.total ?? null }));
}
