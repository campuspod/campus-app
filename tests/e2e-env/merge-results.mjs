// Rebuilds test-reports/results-all.json from the latest per-project files (used after re-running
// only some browsers with `node tests/e2e-env/run-all.mjs <project…>`). Same merge rules as run-all.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const PROJECTS = ["chromium", "firefox", "mobile-chrome", "webkit", "mobile-safari"];
const merged = { suites: [], stats: { duration: 0 }, runs: [] };
function strip(suite, project) {
  const specs = (suite.specs || []).map((sp) => ({ ...sp, tests: sp.tests.filter((t) => t.projectName === project) })).filter((sp) => sp.tests.length);
  const suites = (suite.suites || []).map((s) => strip(s, project)).filter(Boolean);
  if (!specs.length && !suites.length) return null;
  return { ...suite, specs, suites };
}
for (const project of PROJECTS) {
  const file = `test-reports/results-${project}.json`;
  if (!existsSync(file)) continue;
  const json = JSON.parse(readFileSync(file, "utf8"));
  merged.suites.push(...(merged.runs.length === 0 ? json.suites : json.suites.map((s) => strip(s, project)).filter(Boolean)));
  merged.stats.duration += json.stats?.duration || 0;
  merged.runs.push({ project, stats: json.stats });
}
writeFileSync("test-reports/results-all.json", JSON.stringify(merged));
for (const r of merged.runs) console.log(`${r.project}: expected=${r.stats?.expected} unexpected=${r.stats?.unexpected} skipped=${r.stats?.skipped}`);
