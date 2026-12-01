/** F20 opportunity options, shared by the admin form, the server schema and the student pages. */
export const OPPORTUNITY_TYPES = [
  { value: "internship", label: "Internship" },
  { value: "job", label: "Job" },
  { value: "fellowship", label: "Fellowship" },
  { value: "scholarship", label: "Scholarship" },
  { value: "program", label: "Program" },
];

export const OPPORTUNITY_MODES = [
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
];

/** Whole days until `iso` (0 when it's today or past). */
export function daysLeft(iso, now = new Date()) {
  const ms = new Date(iso).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.floor(ms / 86_400_000);
}

export const CLOSING_SOON_DAYS = 3;

// ---- F26 eligibility + applications ----
/** Branch keys for explicit eligibility rules and the student's self-reported branch. */
export const BRANCHES = [
  { value: "cse", label: "Computer Science (CSE)" },
  { value: "it", label: "Information Technology (IT)" },
  { value: "ai-ds", label: "AI / ML / Data Science" },
  { value: "ece", label: "Electronics & Communication (ECE)" },
  { value: "eee", label: "Electrical (EEE)" },
  { value: "mech", label: "Mechanical" },
  { value: "civil", label: "Civil" },
  { value: "chem", label: "Chemical" },
  { value: "other", label: "Other" },
];
export const BRANCH_KEYS = BRANCHES.map((b) => b.value);

/** Ordered pipeline; rejected/withdrawn can end it at any point. Offer and accepted stay distinct. */
export const APPLICATION_STAGES = [
  { value: "interested", label: "Interested" },
  { value: "applied", label: "Applied" },
  { value: "oa", label: "Online test" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];
export const STAGE_KEYS = APPLICATION_STAGES.map((s) => s.value);
const PIPELINE = ["interested", "applied", "oa", "interview", "offer", "accepted"];
const FINAL = new Set(["accepted", "rejected", "withdrawn"]);

/** The next pipeline stage, or null at the end / after a final stage. */
export function nextStage(stage) {
  if (!stage) return "interested";
  if (FINAL.has(stage)) return null;
  const i = PIPELINE.indexOf(stage);
  return i >= 0 && i < PIPELINE.length - 1 ? PIPELINE[i + 1] : null;
}

/** A reason is required unless this is the plain next step (or ending with rejected/withdrawn from an open stage). */
export function stageChangeNeedsReason(from, to) {
  if (!from) return to !== "interested" && to !== "applied";
  if (FINAL.has(from)) return true;
  if (to === "rejected" || to === "withdrawn") return false;
  return nextStage(from) !== to;
}
