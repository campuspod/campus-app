// Runs every browser project in its own fresh isolated database (projects must not share state),
// WebKit/Safari over the local HTTPS proxy, then merges the JSON results into test-reports/.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const RUNS = [
  { project: "chromium", https: false },
  { project: "firefox", https: false },
  { project: "mobile-chrome", https: false },
  { project: "webkit", https: true },
  { project: "mobile-safari", https: true },
];
const only = process.argv.slice(2);
mkdirSync("test-reports", { recursive: true });

const merged = { suites: [], stats: { duration: 0 }, runs: [] };
for (const run of RUNS.filter((r) => !only.length || only.includes(r.project))) {
  console.log(`\n=== ${run.project}${run.https ? " (https)" : ""} ===`);
  const r = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["playwright", "test", "--project=setup", `--project=${run.project}`], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, E2E_HTTPS: run.https ? "1" : "" },
  });
  const file = `test-reports/results-${run.project}.json`;
  if (existsSync("test-results/results.json")) copyFileSync("test-results/results.json", file);
  if (existsSync("playwright-report")) spawnSync(process.platform === "win32" ? "xcopy" : "cp", process.platform === "win32" ? ["/E", "/I", "/Y", "/Q", "playwright-report", `test-reports\\html-${run.project}`] : ["-r", "playwright-report", `test-reports/html-${run.project}`], { stdio: "ignore", shell: process.platform === "win32" });
  const json = JSON.parse(readFileSync(file, "utf8"));
  // Keep setup results only once (from the first run) so the counts aren't inflated.
  const keep = merged.runs.length === 0 ? json.suites : json.suites.map((s) => strip(s, run.project)).filter(Boolean);
  merged.suites.push(...keep);
  merged.stats.duration += json.stats?.duration || 0;
  merged.runs.push({ project: run.project, https: run.https, exit: r.status, stats: json.stats });
}
writeFileSync("test-reports/results-all.json", JSON.stringify(merged));
console.log("\nmerged → test-reports/results-all.json");
for (const x of merged.runs) console.log(`${x.project}: expected=${x.stats?.expected} unexpected=${x.stats?.unexpected} skipped=${x.stats?.skipped} exit=${x.exit}`);

function strip(suite, project) {
  const specs = (suite.specs || []).map((sp) => ({ ...sp, tests: sp.tests.filter((t) => t.projectName === project) })).filter((sp) => sp.tests.length);
  const suites = (suite.suites || []).map((s) => strip(s, project)).filter(Boolean);
  if (!specs.length && !suites.length) return null;
  return { ...suite, specs, suites };
}
