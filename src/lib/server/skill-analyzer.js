import "server-only";
import { mentions, skillByKey, skillsInText } from "@/lib/shared/skills";
import { findTemplate } from "@/lib/shared/role-templates";

/**
 * Built-in, deterministic résumé ↔ role analyzer (F15). No network calls;
 * résumé text never leaves the server. Pure functions so they're unit-tested.
 */

const SECTION_PATTERNS = [
  ["skills", /^(technical\s+)?skills|^core competencies|^tech(nical)? stack|^tools( and| &) technologies/i],
  ["projects", /^(academic\s+|personal\s+|key\s+)?projects?$|^project (work|experience)/i],
  ["experience", /^(work\s+|professional\s+)?experience$|^internships?$|^employment|^work history|^internship experience/i],
  ["education", /^education|^academic (background|qualifications?)/i],
  ["achievements", /^achievements?|^awards?|^certifications?|^accomplishments?|^extra[- ]?curricular|^positions? of responsibility/i],
  ["summary", /^(professional\s+)?summary|^objective|^profile|^about me/i],
];

const SECTION_LABEL = { skills: "Skills", projects: "Projects", experience: "Experience", education: "Education", achievements: "Achievements", summary: "Summary", other: "Other" };

/** Split résumé text into lines tagged with the section they belong to. */
export function sectionize(text) {
  const lines = String(text || "")
    .split(/\r?\n|•|●|▪|◦/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 1);
  let current = "other";
  const out = [];
  for (const line of lines) {
    const bare = line.replace(/[:|•\-–—]+$/g, "").trim();
    const heading = bare.length <= 40 && SECTION_PATTERNS.find(([, re]) => re.test(bare));
    if (heading) {
      current = heading[0];
      continue;
    }
    out.push({ section: current, text: line });
  }
  return out;
}

const REQUIRED_HEAD = /(requirements?|qualifications?|must[- ]have|required|what you('|’)ll need|what we('|’)re looking for|you have|skills)\s*:?\s*$/i;
const PREFERRED_HEAD = /(nice[- ]to[- ]have|preferred|bonus|good[- ]to[- ]have|plus|desirable|added advantage)\s*(skills|qualifications)?\s*:?\s*$/i;
const PREFERRED_INLINE = /\b(preferred|nice to have|is a plus|a plus|bonus|good to have|desirable|advantage)\b/i;

/** Requirements from a pasted job description: required vs preferred where the text says so. */
export function requirementsFromJD(jd) {
  const lines = String(jd || "").split(/\r?\n|•|●|▪|;/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const found = new Map();
  let mode = "required";
  let sawSections = false;
  for (const line of lines) {
    if (line.length <= 60 && PREFERRED_HEAD.test(line)) {
      mode = "preferred";
      sawSections = true;
      continue;
    }
    if (line.length <= 60 && REQUIRED_HEAD.test(line)) {
      mode = "required";
      sawSections = true;
      continue;
    }
    const level = PREFERRED_INLINE.test(line) ? "preferred" : mode;
    for (const key of skillsInText(line)) {
      const prev = found.get(key);
      if (!prev || (prev.level === "preferred" && level === "required")) {
        found.set(key, { key, level, requirement: line.replace(/^[\s\-–•*·\d.)]+/, "").slice(0, 200) });
      }
    }
  }
  return { items: [...found.values()], distinguished: sawSections || [...found.values()].some((f) => f.level === "preferred") };
}

export function requirementsFromTemplate(template, opportunity) {
  const t = template[opportunity === "internship" ? "internship" : "job"];
  const label = `${template.label} · ${opportunity === "internship" ? "Internship" : "Job"} template`;
  return [
    ...t.required.map((key) => ({ key, level: "required", requirement: `${label}: required` })),
    ...t.preferred.map((key) => ({ key, level: "preferred", requirement: `${label}: preferred` })),
  ];
}

function whyFor(key, template) {
  const s = skillByKey(key);
  if (template?.why?.[key]) return template.why[key];
  if (s.kind === "dsa") return `Interviews for this role test ${s.label.toLowerCase()}.`;
  if (s.kind === "knowledge") return `Understanding ${s.label} is expected for this role.`;
  return `This role uses ${s.label} in day-to-day work.`;
}

function excerptOf(line, key) {
  const t = line.text;
  if (t.length <= 160) return t;
  const lower = t.toLowerCase();
  const syn = skillByKey(key).syn.find((x) => lower.includes(x)) || "";
  const at = Math.max(0, lower.indexOf(syn) - 60);
  return `${at > 0 ? "…" : ""}${t.slice(at, at + 150).trim()}${at + 150 < t.length ? "…" : ""}`;
}

const STRONG = new Set(["projects", "experience", "achievements"]);
const STATUS_RANK = { not_found: 0, needs_evidence: 1, evidenced: 2 };

/** Classify each requirement against the résumé lines. */
export function classify(requirements, lines, template) {
  return requirements
    .map((r) => {
      const hits = lines.filter((l) => mentions(l.text, r.key));
      const strong = hits.find((l) => STRONG.has(l.section));
      const status = strong ? "evidenced" : hits.length ? "needs_evidence" : "not_found";
      const best = strong || hits[0] || null;
      return {
        key: r.key,
        label: skillByKey(r.key).label,
        kind: skillByKey(r.key).kind,
        level: r.level,
        status,
        excerpt: best ? excerptOf(best, r.key) : null,
        excerptSection: best ? SECTION_LABEL[best.section] : null,
        requirement: r.requirement,
        why: whyFor(r.key, template),
        userKnows: false,
      };
    })
    .sort((a, b) => (a.level === b.level ? 0 : a.level === "required" ? -1 : 1) || STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.label.localeCompare(b.label));
}

const API_LINE = /\b(api|apis|rest|backend|endpoint|server)\b/i;
const API_DETAIL = /\b(get|post|put|delete|patch|endpoint|route|jwt|oauth|auth|authentication|test|tests|tested|swagger|openapi)\b/i;
const METRIC = /\d/;

/** Section-by-section edits grounded in the student's own lines. */
export function suggestEdits(lines, skills) {
  const out = [];
  const strongLines = lines.filter((l) => STRONG.has(l.section) && l.text.length > 25);
  for (const l of strongLines) {
    if (out.length >= 4) break;
    if (API_LINE.test(l.text) && !API_DETAIL.test(l.text)) {
      out.push({ section: SECTION_LABEL[l.section], line: l.text.slice(0, 220), suggestion: "Say what the API does: name the main endpoints, how users authenticate (e.g. JWT or sessions), and how you tested it.", skill: "rest" });
    }
  }
  let metricCount = 0;
  for (const l of strongLines) {
    if (metricCount >= 3) break;
    if (!METRIC.test(l.text) && !out.some((o) => o.line === l.text.slice(0, 220))) {
      out.push({ section: SECTION_LABEL[l.section], line: l.text.slice(0, 220), suggestion: "Add a concrete result from this work — users, data size, speed-up, accuracy or time saved — only numbers you can stand behind." });
      metricCount += 1;
    }
  }
  for (const s of skills.filter((x) => x.status === "needs_evidence" && x.level === "required").slice(0, 3)) {
    out.push({ section: s.excerptSection || "Skills", line: s.excerpt, suggestion: `${s.label} is listed but no project or experience shows it. Add a bullet to a project where you actually used ${s.label} (what you built with it and why), or build a small one before listing it.`, skill: s.key });
  }
  for (const s of skills.filter((x) => x.status === "not_found" && x.level === "required").slice(0, 3)) {
    out.push({ section: "Skills", line: null, suggestion: `The role asks for ${s.label}. If you've genuinely used it, add it with where you used it; otherwise practise it below before listing it.`, skill: s.key });
  }
  if (!lines.some((l) => l.section === "projects" || l.section === "experience")) {
    out.push({ section: "Projects", line: null, suggestion: "Add a Projects or Experience section with 2–3 bullets per item: what you built, the tech you used, and the outcome." });
  }
  return out;
}

/**
 * Full analysis. Throws AnalyzerInputError when there's nothing to compare against.
 * @param {{resumeText:string, role:string, opportunity:"job"|"internship", jd?:string}} input
 */
export class AnalyzerInputError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function analyzeResume({ resumeText, role, opportunity, jd }) {
  const template = findTemplate(role);
  let requirements;
  let source;
  let distinguished = true;
  if (jd && jd.trim().length >= 40) {
    const fromJd = requirementsFromJD(jd);
    if (fromJd.items.length) {
      requirements = fromJd.items;
      source = "job_description";
      distinguished = fromJd.distinguished;
    }
  }
  if (!requirements) {
    if (!template) {
      throw new AnalyzerInputError(
        jd ? "jd_unrecognized" : "needs_jd",
        jd
          ? "We couldn't find recognizable skills in that job description. Paste the full requirements section."
          : "We don't have a template for that role yet. Paste the job description so we can read its requirements.",
      );
    }
    requirements = requirementsFromTemplate(template, opportunity);
    source = jd ? "template_fallback" : "template";
  }
  const lines = sectionize(resumeText);
  if (lines.length < 3) throw new AnalyzerInputError("resume_empty", "The résumé text is too short to analyze.");
  const skills = classify(requirements, lines, template);
  const counts = { evidenced: 0, needs_evidence: 0, not_found: 0 };
  for (const s of skills) counts[s.status] += 1;
  return {
    source,
    templateKey: template?.key || null,
    templateLabel: template ? `${template.label} · ${opportunity === "internship" ? "Internship" : "Job"}` : null,
    distinguished,
    skills,
    counts,
    suggestions: suggestEdits(lines, skills),
  };
}
