// Light/dark audit of every static page route (owner request 2026-12-01: "where is dark/light theme
// missing?"). Each page is opened as the role that may see it, with the cp-theme cookie set.
// Findings are soft assertions, so one run lists every page and every problem:
//   dark  → the page surface turns dark, no large light "islands" remain, native dropdowns/date
//           pickers render dark (color-scheme), and the theme toggle is offered;
//   light → the page surface is light.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test, expect, readyPage } from "../fixtures.js";
import { setTheme, settle } from "../helpers/ui.js";
import { findOne } from "../helpers/db.js";
import { fixtures } from "../helpers/env.js";

function discover(dir = "src/app", segs = []) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name.startsWith("_") || name === "api") continue;
      out.push(...discover(full, /^\(.*\)$/.test(name) ? segs : [...segs, name]));
    } else if (name === "page.js") out.push("/" + segs.join("/"));
  }
  return out;
}

const SKIP = new Set(["/profile", "/search", "/setup/owner", "/setup/invite", "/reset-password", "/register/complete"]);
const roleFor = (p) =>
  p === "/" || /^\/(login|register|forgot-password|explore|privacy|terms|about|contact)(\/|$)/.test(p)
    ? null
    : p.startsWith("/admin")
      ? "admin"
      : p.startsWith("/college")
        ? "faculty"
        : p.startsWith("/organizer") || p.startsWith("/judge")
          ? "organizer"
          : "studentA";
const ROUTES = [...new Set(discover().map((p) => (p === "/" ? "/" : p.replace(/\/$/, ""))))].filter((p) => !p.includes("[") && !SKIP.has(p)).sort();

function audit() {
  const lum = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (a < 0.5) return null;
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const surface = (el) => {
    while (el) {
      const l = lum(getComputedStyle(el).backgroundColor);
      if (l !== null) return l;
      el = el.parentElement;
    }
    return lum(getComputedStyle(document.body).backgroundColor) ?? 1;
  };
  const main = document.querySelector("main") || document.body;
  const islands = [];
  for (const el of main.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || el.closest("svg")) continue;
    const l = lum(cs.backgroundColor);
    if (l === null || l < 0.8) continue;
    const b = el.getBoundingClientRect();
    if (b.width * b.height < 6000 || b.width < 60 || b.height < 30) continue;
    islands.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join(".")} (${Math.round(b.width)}×${Math.round(b.height)})`);
  }
  const controls = [...document.querySelectorAll("select, input[type=date], input[type=datetime-local], input[type=time]")]
    .filter((el) => el.getBoundingClientRect().width > 0)
    .filter((el) => !/dark/.test(getComputedStyle(el).colorScheme))
    .map((el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}`);
  // Form fields whose own fill stays light (e.g. the composer's language picker reported 2026-12-01).
  const lightFields = [...main.querySelectorAll("select, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea")]
    .filter((el) => el.getBoundingClientRect().width > 0)
    .filter((el) => (lum(getComputedStyle(el).backgroundColor) ?? 0) > 0.6)
    .map((el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${[...el.classList].slice(0, 2).join(".")}`);
  return {
    theme: document.documentElement.dataset.theme || "",
    surface: Math.round(surface(main) * 1000) / 1000,
    islands: islands.slice(0, 6),
    islandCount: islands.length,
    controls: controls.slice(0, 6),
    lightFields: lightFields.slice(0, 6),
    toggle: Boolean([...document.querySelectorAll("button")].find((b) => /Switch to (dark|light) theme/i.test(b.getAttribute("aria-label") || b.textContent || ""))),
  };
}

async function runAudit(browser, path, role) {
  const out = {};
  for (const theme of ["dark", "light"]) {
    const ctx = await browser.newContext({ storageState: role ? `tests/.e2e-state/${role}.json` : undefined, viewport: { width: 1280, height: 800 } });
    await setTheme(ctx, theme);
    const page = readyPage(await ctx.newPage());
    const res = await page.goto(path);
    await settle(page);
    out[theme] = { status: res?.status() ?? 0, url: new URL(page.url()).pathname, ...(await page.evaluate(audit)) };
    await ctx.close();
  }
  await test.info().attach("theme-audit", { body: JSON.stringify(out, null, 2), contentType: "application/json" });
  const d = out.dark;
  expect.soft(d.surface, `${path}: page stays light in dark theme (surface luminance ${d.surface})`).toBeLessThan(0.2);
  expect.soft(d.islands, `${path}: light blocks left in dark theme`).toEqual([]);
  expect.soft(d.controls, `${path}: native dropdown/date controls not dark in dark theme`).toEqual([]);
  expect.soft(d.lightFields, `${path}: form fields with a light fill in dark theme`).toEqual([]);
  expect.soft(d.toggle, `${path}: no light/dark toggle on this page`).toBe(true);
  expect.soft(out.light.surface, `${path}: page stays dark in light theme (surface luminance ${out.light.surface})`).toBeGreaterThan(0.5);
}

// Detail pages: ids of records the earlier specs created in this isolated run (read-only lookups).
const DETAIL = [
  ["/opportunities/:id", "opportunities", { status: "published" }, "studentA"],
  ["/events/:id", "events", { status: "published" }, "studentA"],
  ["/teams/:id", "teams", {}, "studentA"],
  ["/hackathons/:id", "hackathons", { status: { $ne: "draft" } }, "studentA"],
  ["/quizzes/:id", "quizzes", { status: "published" }, "studentA"],
  ["/dsa/:id", "dsaProblems", { status: "published" }, "studentA"],
  ["/posts/:id", "posts", { status: { $ne: "removed" } }, "studentA"],
  ["/admin/quizzes/:id", "quizzes", {}, "admin"],
  ["/admin/dsa/:id", "dsaProblems", {}, "admin"],
  ["/organizer/:id", "hackathons", {}, "organizer"],
];
test.describe("theme audit detail pages", () => {
  test("theme audit /profile/:id (studentA)", async ({ browser }) => {
    await runAudit(browser, `/profile/${fixtures().users.studentA.id}`, "studentA");
  });
  test("theme audit /learning/modules/:skill (studentA)", async ({ browser }) => {
    await runAudit(browser, "/learning/modules/sql", "studentA");
  });
  for (const [pattern, collection, filter, role] of DETAIL) {
    test(`theme audit ${pattern} (${role})`, async ({ browser }) => {
      const doc = await findOne(collection, filter, { _id: 1 });
      test.skip(!doc, `no ${collection} record in this run`);
      await runAudit(browser, pattern.replace(":id", String(doc._id)), role);
    });
  }
});

for (const path of ROUTES) {
  const role = roleFor(path);
  test(`theme audit ${path}${role ? ` (${role})` : ""}`, async ({ browser }) => {
    await runAudit(browser, path, role);
  });
}
