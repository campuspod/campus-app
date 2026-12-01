/**
 * F27 PodInterview (MVP Kit v1.1, docs/05 "PodInterview"): text-first practice with the kit's
 * anchored rubric. Self-assessment only until an approved AI evaluator exists; never mastery evidence.
 */
export const ROUNDS = [
  { value: "technical", label: "Technical" },
  { value: "hr", label: "HR" },
];
export const SESSION_MINUTES = 25;
export const QUESTIONS_PER_SESSION = 3;
export const ANSWER_MAX = 3000;

export const ANCHORS = ["Absent", "Major gaps", "Partial", "Mostly correct", "Complete and justified"];
export const RUBRIC = [
  { key: "technical", label: "Technical correctness", rounds: ["technical"], next: "Re-read the key points you missed and practise this skill before the next round." },
  { key: "reasoning", label: "Reasoning", rounds: ["technical", "hr"], next: "Say why, not just what: state the trade-off or the reason behind each step." },
  { key: "clarity", label: "Communication clarity", rounds: ["technical", "hr"], next: "Lead with a one-line answer, then explain in 2–3 short points." },
  { key: "examples", label: "Evidence and examples", rounds: ["technical", "hr"], next: "Add one concrete example from your own project or coursework (STAR: situation, task, action, result)." },
];

export const dimensionsFor = (round) => RUBRIC.filter((d) => d.rounds.includes(round)).map((d) => d.key);

/** Key points authored one per line → clean list. */
export const splitPoints = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-*•\d.)]+\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 12);

/**
 * Deterministic pick: never-seen first (by id), then the least recently seen.
 * @param {{id:string}[]} pool @param {Map<string, Date>} seen id → last seen
 */
export function pickQuestions(pool, seen, n = QUESTIONS_PER_SESSION) {
  const unseen = pool.filter((q) => !seen.has(q.id)).sort((a, b) => (a.id < b.id ? -1 : 1));
  const old = pool.filter((q) => seen.has(q.id)).sort((a, b) => seen.get(a.id) - seen.get(b.id) || (a.id < b.id ? -1 : 1));
  return [...unseen, ...old].slice(0, n);
}

/** Dimensions rated 2 or lower → next steps (deduplicated), with practice links for skilled technical questions. */
export function actionList(session) {
  const out = [];
  const seen = new Set();
  for (const q of session.questions || []) {
    const r = session.ratings?.[q.id];
    if (!r) continue;
    for (const d of RUBRIC) {
      if (r[d.key] === undefined || r[d.key] > 2) continue;
      const key = `${d.key}:${d.key === "technical" ? q.skill || "" : ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ dimension: d.label, text: d.next, href: d.key === "technical" && q.skill ? `/practice?skill=${q.skill}` : null });
    }
  }
  return out;
}
