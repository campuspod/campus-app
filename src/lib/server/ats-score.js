import "server-only";
import { createHash } from "node:crypto";
import { mentions, skillByKey, skillsInText, termIn } from "@/lib/shared/skills";
import { sectionize } from "./skill-analyzer";

/**
 * Estimated ATS match — Campus Pod's own, deterministic estimate (scoring
 * version "ats-v1"). Pure: no clock, randomness or network. The rules and
 * weights are documented in docs/features/F15-learning/TRD.md.
 */
export const SCORING_VERSION = "ats-v1";

const SECTION_LABEL = { skills: "Skills", projects: "Projects", experience: "Experience", education: "Education", achievements: "Achievements", summary: "Summary", other: "Other" };
const STRONG = new Set(["projects", "experience", "achievements"]);
const LEVEL_RANK = { required: 2, unclear: 1, preferred: 0 };

const REQUIRED_HEAD = /^(key\s+)?(requirements?|qualifications?|must[- ]haves?|required( skills)?|what you('|’)ll need|what we('|’)re looking for|you have|skills( required)?|who you are|eligibility)\s*:?\s*$/i;
const PREFERRED_HEAD = /^(nice[- ]to[- ]haves?|preferred( skills| qualifications)?|bonus( points)?|good[- ]to[- ]have|plus|desirable|added advantage|it('|’)s a plus if)\s*:?\s*$/i;
const OTHER_HEAD = /^(about (us|the (role|company|team))|responsibilities|what you('|’)ll do|role overview|benefits|perks|why join us|location|compensation|stipend)\s*:?\s*$/i;
const PREFERRED_INLINE = /\b(preferred|nice to have|is a plus|a plus|bonus|good to have|desirable|added advantage|advantageous)\b/i;
const REQUIRED_INLINE = /\b(must|required|mandatory|essential|strong (knowledge|understanding|proficiency)|proficient in|minimum)\b/i;

const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const stripBullet = (s) => s.replace(/^[\s\-–•*·\d.)]+/, "").trim();
const round1 = (n) => Math.round(n * 10) / 10;

/** Normalised JD for baseline keys (case, whitespace and bullets ignored). */
export const normalizeJd = (jd) => clean(String(jd || "").toLowerCase().replace(/[•●▪◦*]/g, " "));

export function baselineKey({ opportunity, role, jd }) {
  return createHash("sha256").update([SCORING_VERSION, opportunity, clean(role).toLowerCase(), normalizeJd(jd)].join("␟")).digest("hex");
}

/**
 * Requirements from a job description. Levels: required | preferred | unclear.
 * Also returns lines that mention no recognised skill (not assessed).
 */
export function extractRequirements(jd) {
  const lines = String(jd || "")
    .split(/\r?\n|•|●|▪|;/)
    .map(clean)
    .filter(Boolean);
  const found = new Map();
  const unassessed = [];
  let mode = "unclear";
  let structured = false;
  for (const line of lines) {
    const bare = line.replace(/[:\-–—]+$/g, "").trim();
    if (bare.length <= 60 && PREFERRED_HEAD.test(bare)) {
      mode = "preferred";
      structured = true;
      continue;
    }
    if (bare.length <= 60 && REQUIRED_HEAD.test(bare)) {
      mode = "required";
      structured = true;
      continue;
    }
    if (bare.length <= 60 && OTHER_HEAD.test(bare)) {
      mode = "unclear";
      continue;
    }
    const keys = skillsInText(line);
    let level = mode;
    if (PREFERRED_INLINE.test(line)) level = "preferred";
    else if (REQUIRED_INLINE.test(line)) level = "required";
    if (level !== "unclear") structured = true;
    if (!keys.length) {
      if (line.length >= 25 && /[a-z]/i.test(line)) unassessed.push(stripBullet(line).slice(0, 140));
      continue;
    }
    for (const key of keys) {
      const prev = found.get(key);
      if (!prev || LEVEL_RANK[level] > LEVEL_RANK[prev.level]) {
        found.set(key, { key, level, jdExcerpt: stripBullet(line).slice(0, 220), jdTerm: termIn(line, key) });
      }
    }
  }
  return { items: [...found.values()], unassessed, structured };
}

function excerpt(text, key) {
  if (text.length <= 170) return text;
  const lower = text.toLowerCase();
  const term = (termIn(text, key) || "").toLowerCase();
  const at = Math.max(0, lower.indexOf(term) - 60);
  return `${at > 0 ? "…" : ""}${text.slice(at, at + 160).trim()}${at + 160 < text.length ? "…" : ""}`;
}

/** Evidence for one requirement: strongest résumé line wins. */
function evidenceFor(req, lines) {
  const hits = lines.filter((l) => mentions(l.text, req.key));
  const strong = hits.find((l) => STRONG.has(l.section));
  const best = strong || hits[0] || null;
  return {
    status: strong ? "evidenced" : hits.length ? "needs_evidence" : "not_found",
    evidence: best ? { section: SECTION_LABEL[best.section], text: excerpt(best.text, req.key), term: termIn(best.text, req.key) } : null,
  };
}

const CREDIT = { evidenced: 1, needs_evidence: 0.5, not_found: 0 };
const ROLE_STOP = new Set(["intern", "internship", "junior", "senior", "trainee", "fresher", "entry", "level", "the", "and", "for", "of", "with", "graduate"]);
const UNREADABLE = /[�\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

/**
 * Score a résumé against a job description. Throws {code:"jd_unrecognized"} when
 * no requirement can be recognised.
 */
export function scoreResume({ resumeText, jd, role }) {
  const text = String(resumeText || "");
  const req = extractRequirements(jd);
  if (!req.items.length) {
    const e = new Error("We couldn't recognise any skills in that job description. Paste the full requirements section.");
    e.code = "jd_unrecognized";
    throw e;
  }
  const lines = sectionize(text);
  const skills = req.items
    .map((r) => {
      const meta = skillByKey(r.key);
      return { key: r.key, label: meta.label, kind: meta.kind, level: r.level, jdExcerpt: r.jdExcerpt, jdTerm: r.jdTerm, ...evidenceFor(r, lines) };
    })
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || CREDIT[a.status] - CREDIT[b.status] || a.label.localeCompare(b.label));

  // A + B with redistribution when a bucket is empty.
  const reqItems = skills.filter((s) => s.level !== "preferred");
  const prefItems = skills.filter((s) => s.level === "preferred");
  const mean = (list) => (list.length ? list.reduce((n, s) => n + CREDIT[s.status], 0) / list.length : 0);
  let maxA = 40;
  let maxB = 15;
  if (!prefItems.length) [maxA, maxB] = [55, 0];
  else if (!reqItems.length) [maxA, maxB] = [0, 55];
  const A = round1(maxA * mean(reqItems));
  const B = round1(maxB * mean(prefItems));

  // C: relevant experience and keywords (25).
  const strongLines = lines.filter((l) => STRONG.has(l.section));
  const c1 = strongLines.length >= 2 ? 5 : 0;
  const c2 = strongLines.some((l) => /\d/.test(l.text)) ? 5 : 0;
  const roleWords = [...new Set(clean(role).toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length >= 3 && !ROLE_STOP.has(w)))];
  const lowerText = text.toLowerCase();
  const roleHits = roleWords.filter((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[+#]/g, "\\$&")}`, "i").test(lowerText));
  const c3 = roleWords.length ? round1((5 * roleHits.length) / roleWords.length) : 5;
  const mentioned = skills.filter((s) => s.status !== "not_found");
  const c4 = round1((10 * mentioned.length) / skills.length);
  const C = round1(c1 + c2 + c3 + c4);

  // D: readability (20).
  const chars = text.replace(/\s/g, "").length;
  const sectionsFound = new Set(lines.map((l) => l.section).filter((s) => ["summary", "skills", "education", "experience", "projects"].includes(s)));
  const words = text.split(/\s+/).filter(Boolean).length;
  const longShare = lines.length ? lines.filter((l) => l.text.length > 220).length / lines.length : 1;
  const badShare = text.length ? (text.match(UNREADABLE) || []).length / text.length : 1;
  const email = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text);
  const phone = /(\+?\d[\d\s-]{8,}\d)/.test(text) && text.replace(/\D/g, "").length >= 10;
  const d = {
    d1: chars >= 600 ? 4 : chars >= 300 ? 2 : 0,
    d2: sectionsFound.size >= 3 ? 4 : sectionsFound.size === 2 ? 2 : 0,
    d3: (email ? 3 : 0) + (phone ? 1 : 0),
    d4: words >= 200 && words <= 900 ? 4 : (words >= 120 && words < 200) || (words > 900 && words <= 1300) ? 2 : 0,
    d5: longShare <= 0.1 ? 2 : 0,
    d6: badShare < 0.02 ? 2 : 0,
  };
  const D = d.d1 + d.d2 + d.d3 + d.d4 + d.d5 + d.d6;

  const limits = [];
  if (req.unassessed.length) {
    limits.push({ kind: "jd_unassessed", text: `${req.unassessed.length} job-description ${req.unassessed.length === 1 ? "line mentions" : "lines mention"} no skill we recognise, so ${req.unassessed.length === 1 ? "it isn't" : "they aren't"} scored.`, examples: req.unassessed.slice(0, 3) });
  }
  const unclear = skills.filter((s) => s.level === "unclear");
  if (unclear.length) {
    limits.push({ kind: "unclear", text: `${unclear.length} ${unclear.length === 1 ? "skill isn't" : "skills aren't"} marked required or preferred in the job description, so ${unclear.length === 1 ? "it's" : "they're"} scored as required: ${unclear.map((s) => s.label).join(", ")}.` });
  }
  const missingSections = ["skills", "education", "experience", "projects"].filter((s) => !sectionsFound.has(s));
  if (missingSections.length) limits.push({ kind: "sections", text: `No ${missingSections.map((s) => SECTION_LABEL[s]).join(", ")} heading was found in the résumé text, so lines may be read as the wrong section.` });
  if (chars < 600) limits.push({ kind: "short_text", text: `Only ${chars} characters were read from the résumé. If it's a scanned or designed PDF, some text may be missing.` });
  if (!email) limits.push({ kind: "contact", text: "No email address was found." });
  limits.push({ kind: "proficiency", text: "A résumé can't show how well you know a skill. “Not found” means no evidence in the text, not that you lack the skill." });

  const parts = {
    required: { points: A, max: maxA, label: "Required skills evidenced" },
    preferred: { points: B, max: maxB, label: "Preferred skills evidenced" },
    experience: { points: C, max: 25, label: "Relevant experience and keywords" },
    readability: { points: D, max: 20, label: "Résumé readability" },
  };
  return {
    version: SCORING_VERSION,
    total: Math.round(A + B + C + D),
    parts,
    details: { c: { c1, c2, c3, c4, roleWords, roleHits }, d: { ...d, chars, words, sections: [...sectionsFound] }, structured: req.structured, limits },
    skills,
    lines,
  };
}

// ---------------- recommendations ----------------

const hashId = (...p) => createHash("sha1").update(p.join("|")).digest("hex").slice(0, 12);
const API_LINE = /\b(api|apis|rest|backend|endpoint|server)\b/i;
const API_DETAIL = /\b(get|post|put|delete|patch|endpoint|route|jwt|oauth|auth|authentication|test|tests|tested|swagger|openapi)\b/i;

/** `[[key|Label]]` blanks in suggested wording that the student must fill. */
export function blanksIn(text) {
  return [...String(text).matchAll(/\[\[([a-z]+)\|([^\]]+)\]\]/g)].map((m) => ({ key: m[1], label: m[2] }));
}
export function fillBlanks(text, values = {}) {
  const missing = blanksIn(text).filter((b) => !clean(values[b.key]));
  if (missing.length) return { ok: false, missing };
  return { ok: true, text: String(text).replace(/\[\[([a-z]+)\|[^\]]+\]\]/g, (_, k) => clean(values[k]).slice(0, 120)) };
}

/**
 * Section-grouped, priority-ordered recommendations grounded in the résumé's own
 * lines. Facts the résumé doesn't contain are left as blanks for the student.
 */
export function recommend({ skills, lines, role }) {
  const out = [];
  const skillsLine = lines.find((l) => l.section === "skills") || null;
  const strongLines = lines.filter((l) => STRONG.has(l.section) && l.text.length > 25);
  const label = (s) => s.label;
  const why = (s, extra) => `The job ${s.level === "preferred" ? "lists" : "asks for"} ${s.label}${s.jdExcerpt ? ` (“${s.jdExcerpt.slice(0, 90)}${s.jdExcerpt.length > 90 ? "…" : ""}”)` : ""}. ${extra}`;

  for (const s of skills.filter((x) => x.status === "not_found" && x.level !== "preferred")) {
    out.push({
      id: hashId("missing", s.key),
      kind: "missing_required",
      priority: 1,
      section: "Projects",
      skill: s.key,
      current: null,
      suggested: `[[what|What you built]] using ${s.label}, [[outcome|what it did or achieved]]`,
      why: why(s, "Nothing in your résumé shows it yet. Only add this if you've really used it — otherwise choose Teach me this skill."),
    });
  }
  for (const s of skills.filter((x) => x.status === "needs_evidence" && x.level !== "preferred")) {
    out.push({
      id: hashId("weak", s.key),
      kind: s.level === "unclear" ? "weak_unclear" : "weak_required",
      priority: 2,
      section: "Projects",
      skill: s.key,
      current: s.evidence?.text || null,
      suggested: `Built [[what|what you built]] using ${s.label}, [[outcome|the result]]`,
      why: why(s, `It's only listed (${s.evidence?.section || "Skills"}). A project or experience bullet that shows how you used it is stronger evidence.`),
    });
  }
  // Keyword placement: used in a project but missing from the Skills line.
  for (const s of skills.filter((x) => x.status === "evidenced")) {
    if (skillsLine && !mentions(skillsLine.text, s.key)) {
      out.push({
        id: hashId("skills_add", s.key),
        kind: "skills_add",
        priority: 3,
        section: "Skills",
        skill: s.key,
        current: skillsLine.text,
        suggested: `${skillsLine.text.replace(/[.,;\s]+$/, "")}, ${s.jdTerm || s.label}`,
        add: s.jdTerm || s.label,
        why: why(s, `Your ${s.evidence.section} shows it (“${s.evidence.text.slice(0, 70)}…”), but your Skills line doesn't name it, where recruiters and ATS filters look first.`),
      });
    }
  }
  // Exact term: the Skills line names the skill with a different word than the job.
  const stem = (t) => t.toLowerCase().replace(/(es|s)$/, "");
  for (const s of skills.filter((x) => x.status !== "not_found" && x.jdTerm && skillsLine && mentions(skillsLine.text, x.key))) {
    const cvTerm = termIn(skillsLine.text, s.key);
    const jdT = s.jdTerm.toLowerCase();
    if (!cvTerm || stem(cvTerm) === stem(jdT) || cvTerm.toLowerCase().includes(jdT) || skillsLine.text.toLowerCase().includes(jdT)) continue;
    out.push({
      id: hashId("exact", s.key),
      kind: "exact_term",
      priority: 4,
      section: "Skills",
      skill: s.key,
      current: skillsLine.text,
      suggested: skillsLine.text.replace(cvTerm, `${cvTerm} (${s.jdTerm})`),
      replaceTerm: cvTerm,
      add: `${cvTerm} (${s.jdTerm})`,
      why: `The job says “${s.jdTerm}” and your résumé says “${cvTerm}”. Some ATS filters match exact words, so naming both keeps the meaning and the keyword.`,
    });
  }
  let metrics = 0;
  for (const l of strongLines) {
    if (API_LINE.test(l.text) && !API_DETAIL.test(l.text)) {
      out.push({
        id: hashId("api", l.text),
        kind: "api_detail",
        priority: 5,
        section: SECTION_LABEL[l.section],
        skill: "rest",
        current: l.text,
        suggested: `${l.text.replace(/[.\s]+$/, "")} ([[endpoints|main endpoints]], [[auth|how users sign in]], tested with [[tool|testing tool]])`,
        why: `For a ${role} role, interviewers ask what your API does. Naming endpoints, authentication and testing shows real backend work.`,
      });
    } else if (!/\d/.test(l.text) && metrics < 3) {
      metrics += 1;
      out.push({
        id: hashId("metric", l.text),
        kind: "metric",
        priority: 6,
        section: SECTION_LABEL[l.section],
        skill: null,
        current: l.text,
        suggested: `${l.text.replace(/[.\s]+$/, "")}, [[result|a measurable result, e.g. users, time saved, accuracy]]`,
        why: "A number shows the size or impact of your work. Use only a figure you can explain in an interview.",
      });
    }
  }
  const summary = lines.find((l) => l.section === "summary");
  const roleWords = clean(role).toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !ROLE_STOP.has(w));
  if (!summary || !roleWords.some((w) => summary.text.toLowerCase().includes(w))) {
    const shown = skills.filter((s) => s.status === "evidenced").slice(0, 3).map(label);
    out.push({
      id: hashId("summary", role),
      kind: "summary",
      priority: 7,
      section: "Summary",
      skill: null,
      current: summary?.text || null,
      suggested: `[[degree|Degree and year, e.g. B.Tech CSE, 2027]] student targeting ${clean(role)} roles${shown.length ? `, with hands-on ${shown.join(", ")}` : ""}.`,
      why: `A one-line summary that names the ${clean(role)} role and the skills your résumé already proves helps a reader match you in seconds.${shown.length ? "" : " (It names no skills because none are evidenced yet.)"}`,
    });
  }
  const seen = new Set();
  return out.filter((r) => (seen.has(r.id) ? false : seen.add(r.id))).sort((a, b) => a.priority - b.priority);
}
