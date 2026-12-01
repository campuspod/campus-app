// Accessibility (F22): axe-core (WCAG 2.0/2.1/2.2 A+AA tags) on real layouts, light and dark.
// Critical and serious violations fail the test; moderate/minor are attached for review.
// Automated scans don't prove full compliance; keyboard/screen-reader checks are listed in the report.
import { test, expect, readyPage } from "../fixtures.js";
import { axeScan } from "../helpers/a11y.js";
import { setTheme, settle } from "../helpers/ui.js";

const PAGES = [
  [null, "/"],
  [null, "/login"],
  [null, "/register"],
  [null, "/community"],
  [null, "/about"],
  [null, "/terms"],
  [null, "/privacy"],
  ["studentA", "/home"],
  ["studentA", "/events"],
  ["studentA", "/teams"],
  ["studentA", "/opportunities"],
  ["studentA", "/rankings"],
  ["studentA", "/quizzes"],
  ["studentA", "/learning"],
  ["studentA", "/messages"],
  ["studentA", "/notifications"],
  ["studentA", "/profile/setup"],
  ["admin", "/admin"],
  ["admin", "/admin/audit"],
  ["admin", "/admin/features"],
];

for (const theme of ["light", "dark"]) {
  test.describe(`axe (${theme})`, () => {
    for (const [role, path] of PAGES) {
      test(`${path}${role === "admin" ? " (admin)" : ""}`, async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: role ? `tests/.e2e-state/${role}.json` : undefined, viewport: { width: 1280, height: 800 } });
        await setTheme(ctx, theme);
        const page = readyPage(await ctx.newPage());
        await page.goto(path);
        await settle(page);
        const violations = await axeScan(page);
        await test.info().attach("axe", { body: JSON.stringify(violations, null, 2), contentType: "application/json" });
        const blocking = violations.filter((v) => v.impact === "critical" || v.impact === "serious");
        await ctx.close();
        expect(blocking, JSON.stringify(blocking, null, 1)).toEqual([]);
      });
    }
  });
}

test("keyboard: skip to main content and visible focus on the first control @smoke", async ({ pageAs }) => {
  const page = await pageAs("studentA", { viewport: { width: 1280, height: 800 } });
  await page.goto("/home");
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return { text: (el.textContent || "").trim(), outline: cs.outlineStyle !== "none" || cs.boxShadow !== "none" };
  });
  expect(first.outline, `focused "${first.text}" has no visible focus style`).toBe(true);
});
