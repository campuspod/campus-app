/**
 * F23 PodBrain — pure, deterministic skill-mastery engine (MVP Kit v1.1, docs/03_LEARNING_ENGINE.md).
 * Evidence events are derived from immutable source records (submitted quiz attempts, DSA submits,
 * learning checkpoints), so recomputing is always replay-safe. No I/O here.
 * The BKT values are the kit's expert defaults: a provisional estimate, never a placement probability.
 */
import { skillByKey, skillsInText, termIn } from "./skills";
import { DSA_TOPIC_SKILL } from "./dsa-topics";

export const MODEL_VERSION = "bkt-v1";
export const BKT = { prior: 0.25, slip: 0.1, guess: 0.2, transition: 0.08 };
export const REVIEW_DAYS = [1, 3, 7, 14, 30];
const DAY = 86_400_000;

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
/** Local (Asia/Kolkata) calendar day, YYYY-MM-DD. */
export const localDay = (date) => dayFmt.format(date);

const clip = (p) => Math.min(0.99, Math.max(0.01, p));

/** One BKT step. Practice-only, unknown (correct === null) and infra events leave the prior unchanged. */
export function bktUpdate(prior, obs, params = BKT) {
  if (!obs || obs.mode !== "independent" || obs.infra || obs.correct === null || obs.correct === undefined) return prior;
  const { slip, guess, transition } = params;
  const [a, b] = obs.correct ? [1 - slip, guess] : [slip, 1 - guess];
  let p = (prior * a) / (prior * a + (1 - prior) * b);
  if (obs.learning) p += (1 - p) * transition;
  return clip(p);
}

/** The most specific skill named in a text ("SQL joins" → sql-joins, not sql): longest matched term wins. */
export function primarySkill(text) {
  const keys = skillsInText(text);
  if (keys.length < 2) return keys[0] || null;
  return keys.map((k) => ({ k, n: (termIn(text, k) || "").length })).sort((a, b) => b.n - a.n)[0].k;
}

/** Primary skill for a quiz: its topic, else the first tag that maps. Null = unmapped (not scored). */
export function quizSkill(quiz) {
  return primarySkill(quiz?.topic || "") || (quiz?.tags || []).map((t) => primarySkill(t)).find(Boolean) || null;
}

/** Primary skill for a DSA problem (always one; falls back to "algorithms"). */
export function dsaSkill(problem) {
  const topic = String(problem?.topic || "").trim().toLowerCase();
  return DSA_TOPIC_SKILL[topic] || primarySkill(topic) || (problem?.tags || []).map((t) => primarySkill(t)).find(Boolean) || "algorithms";
}

/** Each question of a submitted attempt → one independent, pure-test event. Unanswered = unknown. */
export function quizEvidence(quiz, attempt, skill) {
  if (!skill || !attempt || attempt.status !== "submitted") return [];
  const at = new Date(attempt.submittedAt);
  return (quiz.questions || []).map((q) => {
    const answer = attempt.answers?.[q.id];
    return {
      key: `quiz:${attempt._id}:${q.id}`,
      item: `quiz:${quiz._id}:${q.id}`,
      skill,
      source: "quiz",
      mode: "independent",
      learning: false,
      correct: answer === undefined || answer === null || answer === "" ? null : answer === q.correctOptionId,
      at,
    };
  });
}

const MISTAKE_OF = { wrong_answer: "wrong_answer", runtime_error: "runtime", time_limit: "time_limit", compile_error: "compile" };

/**
 * DSA `submit` rows for ONE problem → one event per local day (several submits the same day are one
 * observation). Judge errors are ignored; a day with only judge errors yields nothing.
 */
export function dsaEvidence(submissions, problem, skill) {
  const days = new Map();
  for (const s of submissions) {
    if (s.kind !== "submit" || s.verdict === "judge_error") continue;
    const at = new Date(s.createdAt);
    const day = localDay(at);
    const d = days.get(day) || { correct: false, proctored: true, at, mistakes: [] };
    if (s.verdict === "accepted") d.correct = true;
    else if (MISTAKE_OF[s.verdict]) d.mistakes.push(MISTAKE_OF[s.verdict]);
    if (!s.proctored) d.proctored = false;
    if (at > d.at) d.at = at;
    days.set(day, d);
  }
  return [...days.entries()].map(([day, d]) => ({
    key: `dsa:${problem._id}:${day}`,
    item: `dsa:${problem._id}`,
    skill,
    source: "dsa",
    mode: "independent",
    learning: !d.proctored,
    correct: d.correct,
    mistakes: d.mistakes,
    at: d.at,
  }));
}

/**
 * F24 recall answers → independent, pure-test events on the SAME item (a repeat is retention,
 * not unseen transfer, so distinct-item counts don't grow). One row per item per local day.
 */
export function recallEvidence(rows) {
  return rows.map((r) => ({
    key: `recall:${r.item}:${r.day}`,
    item: r.item,
    skill: r.skill,
    source: "recall",
    mode: "independent",
    learning: false,
    correct: Boolean(r.correct),
    at: new Date(r.at),
  }));
}

/** Learning checkpoints show answers and allow retakes: practice evidence, never mastery. */
export function checkpointEvidence(progress) {
  if (!progress?.checkpoint || !skillByKey(progress.skill)) return [];
  const c = progress.checkpoint;
  return [
    {
      key: `module:${progress.skill}`,
      item: `module:${progress.skill}`,
      skill: progress.skill,
      source: "checkpoint",
      mode: "practice",
      learning: true,
      correct: c.total ? c.correct === c.total : null,
      at: new Date(progress.updatedAt || progress.checkpoint.passedAt || 0),
    },
  ];
}

const same = (a, b) => a.correct === b.correct && a.mode === b.mode && a.item === b.item && a.skill === b.skill;

/** Ordered, de-duplicated events. A conflicting duplicate key fails closed (dropped, counted). */
export function canonical(events) {
  const seen = new Map();
  let conflicts = 0;
  for (const e of [...events].sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1))) {
    const prev = seen.get(e.key);
    if (!prev) seen.set(e.key, e);
    else if (!same(prev, e)) {
      conflicts += 1;
      seen.set(e.key, { ...prev, conflict: true });
    }
  }
  return { events: [...seen.values()].filter((e) => !e.conflict), conflicts };
}

export function statusFor(p, items, retained) {
  if (items < 2) return "unknown";
  if (p < 0.6) return "emerging";
  if (p < 0.85 || items < 3) return "developing";
  return retained ? "retained" : "demonstrated";
}

export const confidenceFor = (items) => (items < 3 ? "low" : items <= 5 ? "medium" : "higher");

/** Kit baseline review intervals over scored events: success → 1,3,7,14,30 days; miss → 1 day. */
export function reviewSchedule(scored) {
  let streak = 0;
  let due = null;
  for (const e of scored) {
    if (e.correct) {
      due = new Date(e.at.getTime() + REVIEW_DAYS[Math.min(streak, REVIEW_DAYS.length - 1)] * DAY);
      streak += 1;
    } else {
      streak = 0;
      due = new Date(e.at.getTime() + DAY);
    }
  }
  return { streak, due };
}

function reasonFor(status, items, correctItems, p) {
  if (status === "unknown") return `${items} independent item${items === 1 ? "" : "s"} so far; at least 2 different items are needed for an estimate.`;
  if (status === "emerging") return `${correctItems} of ${items} independent items correct; keep practising this skill.`;
  if (status === "developing") return items < 3 && p >= 0.85 ? "Strong so far; 1 more different item is needed to call it demonstrated." : `${correctItems} of ${items} independent items correct; a few more correct answers move this to demonstrated.`;
  if (status === "demonstrated") return "Demonstrated on your own. A correct answer 7+ days after your first one shows it's retained.";
  return "Demonstrated, and still correct 7+ days later.";
}

/** Mastery for one skill from its events. */
export function masteryFor(events) {
  const { events: list, conflicts } = canonical(events);
  const scored = list.filter((e) => e.mode === "independent" && e.correct !== null && e.correct !== undefined);
  const p = scored.reduce((acc, e) => bktUpdate(acc, e), BKT.prior);
  const items = new Set(scored.map((e) => e.item));
  const correctItems = new Set(scored.filter((e) => e.correct).map((e) => e.item));
  const successes = scored.filter((e) => e.correct);
  const first = successes[0]?.at || null;
  const retained = Boolean(first && successes.some((e) => e.at - first >= 7 * DAY));
  const status = statusFor(p, items.size, retained);
  const mistakes = {};
  for (const e of list) for (const m of e.mistakes || []) mistakes[m] = (mistakes[m] || 0) + 1;
  const { due } = reviewSchedule(scored);
  const last = list.reduce((m, e) => (e.at > m ? e.at : m), new Date(0));
  return {
    p: Math.round(p * 100) / 100,
    status,
    confidence: confidenceFor(items.size),
    items: items.size,
    correctItems: correctItems.size,
    practice: list.filter((e) => e.mode === "practice").length,
    unknown: list.filter((e) => e.mode === "independent" && (e.correct === null || e.correct === undefined)).length,
    mistakes,
    conflicts,
    lastAt: list.length ? last : null,
    reviewDue: status === "unknown" ? null : due,
    reason: reasonFor(status, items.size, correctItems.size, p),
  };
}

// ---- Readiness coverage (software engineer weights from the kit; never a hiring probability) ----
export const COMPETENCIES = [
  { key: "dsa", label: "DSA", weight: 30, critical: true },
  { key: "programming", label: "Programming", weight: 20, critical: true },
  { key: "core", label: "Core CS", weight: 15 },
  { key: "aptitude", label: "Aptitude", weight: 10 },
  { key: "communication", label: "Communication", weight: 10 },
  { key: "projects", label: "Projects", weight: 10 },
  { key: "resume", label: "Résumé", weight: 5 },
];
const PROGRAMMING = ["javascript", "typescript", "python", "java", "cpp", "c", "csharp", "go", "kotlin", "swift", "oop"];
const CORE = ["dbms", "os", "networking", "complexity", "sql", "sql-joins", "database-design", "system-design"];

export function competencyOf(skillKey) {
  const s = skillByKey(skillKey);
  if (!s) return null;
  if (s.kind === "dsa") return "dsa";
  if (PROGRAMMING.includes(skillKey)) return "programming";
  if (CORE.includes(skillKey)) return "core";
  if (skillKey === "communication") return "communication";
  return null;
}

/** Per-competency scores from measured (non-unknown) skills; index suppressed below 70% coverage. */
export function readiness(skills) {
  const total = COMPETENCIES.reduce((n, c) => n + c.weight, 0);
  const rows = COMPETENCIES.map((c) => {
    const measured = skills.filter((s) => competencyOf(s.key) === c.key && s.status !== "unknown");
    const score = measured.length ? Math.round((measured.reduce((n, s) => n + s.p, 0) / measured.length) * 100) : null;
    return { ...c, score, skills: measured.length };
  });
  const covered = rows.filter((r) => r.score !== null).reduce((n, r) => n + r.weight, 0);
  const coverage = covered / total;
  const criticalMissing = rows.some((r) => r.critical && r.score === null);
  const index = coverage < 0.7 || criticalMissing ? null : Math.round(rows.filter((r) => r.score !== null).reduce((n, r) => n + r.score * r.weight, 0) / covered);
  return { rows, coverage: Math.round(coverage * 100), index, provisional: coverage < 1 };
}

export const STATUS_LABELS = {
  unknown: "Not enough evidence",
  emerging: "Emerging",
  developing: "Developing",
  demonstrated: "Demonstrated",
  retained: "Retained",
};

export const MISTAKE_LABELS = { compile: "Compile errors", wrong_answer: "Wrong answers", runtime: "Runtime errors", time_limit: "Time limit exceeded" };

const STATUS_ORDER = ["retained", "demonstrated", "developing", "emerging", "unknown"];

/** Group events by skill → sorted skill rows. */
export function overview(events) {
  const bySkill = new Map();
  for (const e of events) {
    if (!bySkill.has(e.skill)) bySkill.set(e.skill, []);
    bySkill.get(e.skill).push(e);
  }
  const skills = [...bySkill.entries()]
    .map(([key, list]) => ({ key, label: skillByKey(key)?.label || key, ...masteryFor(list) }))
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || b.items - a.items || a.label.localeCompare(b.label));
  return { skills, readiness: readiness(skills), model: MODEL_VERSION };
}
