/**
 * F26 explicit eligibility (MVP Kit v1.1, docs/05 "PodMatch"): eligible only if every stated rule is
 * met; ineligible if a known value fails a stated rule; unknown if a rule needs a value the student
 * hasn't given. Nothing is inferred. Guidance for the student only — never a block or a screen.
 */
import { BRANCHES } from "./opportunity-options";

const branchLabel = (k) => BRANCHES.find((b) => b.value === k)?.label || k;
const present = (v) => v !== null && v !== undefined && v !== "";

export function hasRules(o) {
  return present(o?.minCgpa) || (o?.batches || []).length > 0 || (o?.branches || []).length > 0 || present(o?.maxBacklogs);
}

/** @returns {{status:"eligible"|"ineligible"|"unknown"|"none", checks:{rule:string,label:string,ok:boolean|null,detail:string}[]}} */
export function evaluateEligibility(o, d = {}) {
  if (!hasRules(o)) return { status: "none", checks: [] };
  const checks = [];
  if (present(o.minCgpa)) {
    const ok = present(d.cgpa) ? d.cgpa >= o.minCgpa : null;
    checks.push({ rule: "cgpa", label: `CGPA ${o.minCgpa} or above`, ok, detail: ok === null ? "Add your CGPA to check this." : `Your CGPA: ${d.cgpa}` });
  }
  if ((o.batches || []).length) {
    const ok = present(d.batch) ? o.batches.includes(Number(d.batch)) : null;
    checks.push({ rule: "batch", label: `Batch ${o.batches.join(", ")}`, ok, detail: ok === null ? "Add your graduation year to check this." : `Your batch: ${d.batch}` });
  }
  if ((o.branches || []).length) {
    const ok = present(d.branch) ? o.branches.includes(d.branch) : null;
    checks.push({ rule: "branch", label: `Branch: ${o.branches.map(branchLabel).join(", ")}`, ok, detail: ok === null ? "Add your branch to check this." : `Your branch: ${branchLabel(d.branch)}` });
  }
  if (present(o.maxBacklogs)) {
    const ok = present(d.backlogs) ? d.backlogs <= o.maxBacklogs : null;
    checks.push({ rule: "backlogs", label: `At most ${o.maxBacklogs} active backlog${o.maxBacklogs === 1 ? "" : "s"}`, ok, detail: ok === null ? "Add your active backlogs to check this." : `Your active backlogs: ${d.backlogs}` });
  }
  const status = checks.some((c) => c.ok === false) ? "ineligible" : checks.some((c) => c.ok === null) ? "unknown" : "eligible";
  return { status, checks };
}

export const ELIGIBILITY_LABELS = { eligible: "Eligible", ineligible: "Not eligible", unknown: "Eligibility unknown", none: "No structured criteria" };
