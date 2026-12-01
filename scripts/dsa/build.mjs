// Builds data/dsa/problems.json from the problem definitions in scripts/dsa/problems/.
//   node scripts/dsa/build.mjs          write data/dsa/problems.json
//   node scripts/dsa/build.mjs --check  (npm run dsa:verify) rebuild in memory, run every check,
//                                       and fail if the file differs or any check fails
// Checks: every selected key has a definition and vice versa; statements are long enough and
// carry Input/Output sections; outputs come from solve(), are deterministic, and match an
// independent brute force where one exists; every test fits the schema limits; values pass the
// same limits as dsaValuesSchema.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { rngFor } from "./lib.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const check = process.argv.includes("--check");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const HIDDEN = 15;
const MAX_IO = 20000;
const LANGUAGES = ["java", "python", "cpp", "javascript"];

const selection = JSON.parse(readFileSync(path.join(root, "data/dsa/selection.json"), "utf8"));
const defs = new Map();
const dir = path.join(import.meta.dirname, "problems");
for (const f of readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort()) {
  for (const d of (await import(pathToFileURL(path.join(dir, f)).href)).default) {
    if (defs.has(d.key)) throw new Error(`duplicate definition ${d.key}`);
    defs.set(d.key, d);
  }
}

const clean = (s) =>
  String(s ?? "")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n+$/, "");

const errors = [];
const problems = [];
const missing = selection.filter((s) => !defs.has(s.key)).map((s) => s.key);
const extra = [...defs.keys()].filter((k) => !selection.some((s) => s.key === k));
if (extra.length) errors.push(`definitions not in selection: ${extra.join(", ")}`);

for (const sel of selection) {
  const d = defs.get(sel.key);
  if (!d || (only && only !== sel.key)) continue;
  const fail = (m) => errors.push(`${sel.key}: ${m}`);
  const run = (input) => {
    const t0 = performance.now();
    const out = clean(d.solve(input));
    const ms = performance.now() - t0;
    if (ms > 1500) fail(`solve took ${Math.round(ms)} ms`);
    if (clean(d.solve(input)) !== out) fail("solve is not deterministic");
    return out;
  };
  const verifyBrute = (input, out) => {
    if (d.brute && input.length <= 3000) {
      const b = clean(d.brute(input));
      if (b !== out) fail(`brute force disagrees on input ${JSON.stringify(input.slice(0, 120))}: solve=${JSON.stringify(out.slice(0, 80))} brute=${JSON.stringify(b.slice(0, 80))}`);
    }
  };

  if (!/\nInput\n/.test(d.statement) || !/\nOutput\n/.test(d.statement)) fail("statement needs Input and Output sections");
  if (d.statement.length < 80 || d.statement.length > 6000) fail("statement length out of range");
  if (!d.title || d.title.length > 100) fail("bad title");
  if (!d.topic || d.topic.length > 40) fail("bad topic");

  const examples = d.examples.slice(0, 3).map((ex) => {
    const output = run(ex.input);
    verifyBrute(ex.input, output);
    if (ex.input.length > 2000 || output.length > 2000) fail("example too long");
    return { input: clean(ex.input), output, explanation: ex.explanation || "" };
  });

  const rng = rngFor(sel.key);
  const seen = new Set(examples.map((e) => e.input));
  const hidden = [];
  const candidates = [...(d.edge || [])];
  let attempts = 0;
  while (hidden.length < HIDDEN && attempts < 200) {
    const input = candidates.length ? candidates.shift() : d.gen(rng, attempts++);
    const key = clean(input);
    if (seen.has(key)) continue;
    seen.add(key);
    const output = run(input);
    if (input.length > MAX_IO || output.length > MAX_IO) continue;
    verifyBrute(input, output);
    hidden.push({ input: key, output });
  }
  if (hidden.length < 5) fail(`only ${hidden.length} hidden tests could be generated`);

  const values = {
    title: d.title,
    topic: d.topic,
    difficulty: sel.difficulty,
    tags: (d.tags || []).slice(0, 10),
    companies: sel.companies.slice(0, 6).map((c) => c.slice(0, 40)),
    statement: d.statement.trim(),
    constraints: (d.constraints || "").trim(),
    examples,
    languages: LANGUAGES,
    timeLimitMs: d.timeLimitMs || 2000,
    sampleTests: examples.map(({ input, output }) => ({ input, output })),
    hiddenTests: hidden,
  };
  problems.push({ importKey: `company-dsa/${sel.key}`, reportedByCompanies: sel.reportedBy, values });
}

if (missing.length) console.log(`not written yet (${missing.length}): ${missing.join(", ")}`);
const file = path.join(root, "data/dsa/problems.json");
const json = JSON.stringify({ generatedBy: "scripts/dsa/build.mjs", count: problems.length, problems }, null, 1) + "\n";
if (errors.length) {
  console.error(`${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
if (check) {
  let current = "";
  try {
    current = readFileSync(file, "utf8");
  } catch {}
  if (only) console.log(`checked ${problems.length} problem(s)`);
  else if (current !== json) {
    console.error("data/dsa/problems.json is out of date with the definitions. Run: node scripts/dsa/build.mjs");
    process.exit(1);
  } else console.log(`verified ${problems.length} problems: all checks passed and problems.json is up to date`);
} else {
  writeFileSync(file, json);
  console.log(`wrote ${problems.length} problems to data/dsa/problems.json`);
}
