// Operator/CI tool: run axe-core (WCAG 2.1 A/AA) against rendered HTML from a running build.
// Usage: npm run build && npm start, then: node scripts/a11y-audit.mjs [baseUrl]
// Colour-contrast needs real layout, so it's excluded here; check it in a browser.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const base = process.argv[2] || "http://localhost:3000";
const pages = ["/", "/explore", "/login", "/register", "/forgot-password", "/setup/owner", "/this-page-does-not-exist"];

let failures = 0;
for (const path of pages) {
  const res = await fetch(base + path, { redirect: "manual" });
  const html = await res.text();
  const dom = new JSDOM(html, { url: base + path, runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.eval(axeSource);
  const result = await dom.window.axe.run(dom.window.document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false } },
  });
  const v = result.violations;
  failures += v.length;
  console.log(`${res.status} ${path} — ${v.length ? `${v.length} violation(s)` : "no violations"} (${result.passes.length} rules passed)`);
  for (const item of v) {
    console.log(`   [${item.impact}] ${item.id}: ${item.help}`);
    for (const node of item.nodes.slice(0, 3)) console.log(`      ${node.target.join(" ")}`);
  }
  dom.window.close();
}
process.exit(failures ? 1 : 0);
