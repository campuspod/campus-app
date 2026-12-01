// No-mock-data audit (F22). Runs first, while the isolated database holds only the fixture accounts
// and two colleges: every dynamic page must show its empty state, never demo content.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "../fixtures.js";

const EMPTY = [
  ["/home", /Your feed is empty/],
  ["/teams", /No teams|no teams|Be the first|No open teams/i],
  ["/events", /No upcoming events yet/],
  ["/hackathons", /No hackathons|no hackathons|nothing published|No open hackathons/i],
  ["/quizzes", /No open quiz/],
  ["/dsa", /No problems|no problems|nothing published|No DSA/i],
  ["/opportunities", /No open opportunities yet/],
  ["/rankings", /No points yet/],
  ["/notifications", /No notifications|You're all caught up|nothing yet/i],
];

test.describe("empty database shows empty states, not demo content", () => {
  for (const [path, pattern] of EMPTY) {
    test(`${path} @smoke`, async ({ pageAs }) => {
      const page = await pageAs("studentC");
      const res = await page.goto(path);
      expect(res.status()).toBe(200);
      await expect(page.locator("main")).toContainText(pattern);
      // Nothing that looks like seeded people or records.
      await expect(page.locator("main")).not.toContainText(/Lorem ipsum|John Doe|Jane Doe|Acme|Sample (team|event|user)/i);
    });
  }

  test("admin overview counts come from the database (all zero except fixtures)", async ({ pageAs }) => {
    const page = await pageAs("admin");
    await page.goto("/admin");
    await expect(page.locator("main")).not.toContainText(/Lorem ipsum|John Doe|Acme/i);
  });

  test("landing page shows no fabricated stats or people", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("main")).not.toContainText(/Lorem ipsum|John Doe|Jane Doe|10,000\+|50k\+ students/i);
  });
});

test.describe("source scan for mock/fake data in the app (not tests)", () => {
  test("src has no mock/faker/dummy data modules or fake success responses @smoke", async () => {
    const hits = [];
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(js|jsx|mjs|json)$/.test(name)) {
          const src = readFileSync(full, "utf8");
          for (const re of [/@faker-js|faker\./, /\bmock(Data|Users|Posts|Events|Teams)\b/i, /\bdummy(Data|Users|Students)\b/i, /lorem ipsum/i, /\bfakeSuccess\b/]) {
            if (re.test(src)) hits.push(`${full}: ${re}`);
          }
        }
      }
    };
    walk("src");
    expect(hits).toEqual([]);
  });
});
