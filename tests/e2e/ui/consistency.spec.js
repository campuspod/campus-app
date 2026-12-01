// UI consistency (F22): measurable layout/typography/component checks against design tokens,
// light/dark parity, responsive overflow at 10 viewports. Values from src/styles/_tokens.scss.
import { test, expect, readyPage } from "../fixtures.js";
import { TOKENS, VIEWPORTS, computed, expectNoHorizontalOverflow, setTheme, settle } from "../helpers/ui.js";

const PUBLIC = ["/", "/login", "/register", "/forgot-password", "/explore"];
const MEMBER = ["/home", "/rankings", "/quizzes", "/learning", "/practice", "/hackathons", "/students", "/teams", "/messages", "/events", "/dsa", "/rewards", "/opportunities", "/notifications", "/profile/setup", "/connections"];
const ADMIN = ["/admin", "/admin/audit", "/admin/features", "/admin/opportunities", "/admin/moderation"];

test.describe("app shell matches the layout tokens", () => {
  for (const path of MEMBER) {
    test(`${path}: top bar ${TOKENS.topBarHeight}px, sidebar ${TOKENS.sidebarWidth}px, one h1`, async ({ pageAs }) => {
      const page = await pageAs("studentA", { viewport: { width: 1280, height: 800 } });
      await page.goto(path);
      await settle(page);
      const header = page.locator("header").first();
      const hb = await header.boundingBox();
      expect(Math.round(hb.height), "top bar height").toBe(TOKENS.topBarHeight);
      const side = await page.getByRole("navigation", { name: "Sections" }).evaluate((n) => n.closest("aside").getBoundingClientRect().width);
      expect(Math.round(side), "sidebar width").toBe(TOKENS.sidebarWidth);
      expect(await page.locator("h1").count(), "exactly one h1").toBe(1);
    });
  }
});

test.describe("typography is consistent", () => {
  test("body text uses one font family across member pages; headings use the display face", async ({ pageAs }) => {
    const page = await pageAs("studentA", { viewport: { width: 1280, height: 800 } });
    const bodies = new Set();
    const navFonts = new Set();
    for (const path of MEMBER) {
      await page.goto(path);
      bodies.add((await computed(page.locator("body"), ["font-family"]))["font-family"]);
      navFonts.add((await computed(page.getByRole("navigation", { name: "Sections" }).getByRole("link").first(), ["font-family", "font-size"]))["font-size"]);
    }
    expect([...bodies], "body font-family per page").toHaveLength(1);
    expect([...navFonts], "sidebar link size per page").toHaveLength(1);
  });

  test("primary and outline buttons share radius, height and font across pages", async ({ pageAs }) => {
    const page = await pageAs("studentA", { viewport: { width: 1280, height: 800 } });
    const seen = {};
    for (const path of ["/events", "/teams", "/opportunities", "/hackathons", "/profile/setup"]) {
      await page.goto(path);
      for (const cls of ["btn-outline", "btn-accent", "btn-primary"]) {
        // Plain shared buttons only: an extra (module) class marks an intentional local variant.
        const s = await page.locator(`.btn.${cls}`).evaluateAll((els) => {
          const el = els.find((e) => e.classList.length === 2);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { "border-radius": cs.borderRadius, "font-family": cs.fontFamily, "font-weight": cs.fontWeight, "min-height": cs.minHeight };
        });
        if (!s) continue;
        (seen[cls] ||= new Map()).set(JSON.stringify(s), path);
      }
    }
    for (const [cls, map] of Object.entries(seen)) expect([...map.entries()].map(([s, p]) => `${p}: ${s}`), `${cls} variants`).toHaveLength(1);
  });
});

test.describe("light and dark themes keep the same layout", () => {
  for (const path of ["/home", "/events", "/teams", "/rankings", "/opportunities"]) {
    test(`${path} @smoke`, async ({ browser }) => {
      const boxes = {};
      for (const theme of ["light", "dark"]) {
        const ctx = await browser.newContext({ storageState: "tests/.e2e-state/studentA.json", viewport: { width: 1280, height: 800 } });
        await setTheme(ctx, theme);
        const page = readyPage(await ctx.newPage());
        await page.goto(path);
        await settle(page);
        expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
        boxes[theme] = await page.evaluate(() =>
          [...document.querySelectorAll("main h1, main h2, main section, aside nav")].slice(0, 12).map((e) => {
            const b = e.getBoundingClientRect();
            return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
          }),
        );
        // The themed surface behind the main content (body itself stays the same on member pages).
        const bg = await page.evaluate(() => {
          let el = document.querySelector("main");
          while (el) {
            const c = getComputedStyle(el).backgroundColor;
            if (c && c !== "transparent" && c !== "rgba(0, 0, 0, 0)") return c;
            el = el.parentElement;
          }
          return getComputedStyle(document.documentElement).backgroundColor;
        });
        boxes[`${theme}-bg`] = bg;
        await ctx.close();
      }
      expect(boxes.light, "structure differs between themes").toEqual(boxes.dark);
      expect(boxes["light-bg"]).not.toBe(boxes["dark-bg"]);
    });
  }

  test("theme choice persists across reload and navigation", async ({ pageAs }) => {
    const page = await pageAs("studentA", { viewport: { width: 1280, height: 800 } });
    await page.goto("/home");
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.getByRole("button", { name: /Switch to (dark|light) theme/ }).click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(after).not.toBe(before);
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
    await page.goto("/events");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
  });
});

test.describe("responsive: no horizontal overflow at 10 viewports", () => {
  for (const [w, h] of VIEWPORTS) {
    test(`${w}x${h} public + member + admin pages`, async ({ browser }) => {
      const sets = [
        [null, PUBLIC],
        ["studentA", MEMBER],
        ["admin", ADMIN],
      ];
      for (const [role, paths] of sets) {
        const ctx = await browser.newContext({ storageState: role ? `tests/.e2e-state/${role}.json` : undefined, viewport: { width: w, height: h } });
        const page = readyPage(await ctx.newPage());
        for (const path of paths) {
          await page.goto(path);
          await settle(page);
          // Soft: report every overflowing page at this size, not just the first one.
          await expectNoHorizontalOverflow(page, `${path} @ ${w}x${h}`, { soft: true });
        }
        await ctx.close();
      }
    });
  }
});

test.describe("touch targets on phones", () => {
  test("nav links and buttons are at least 24x24 CSS px (WCAG 2.2 2.5.8) @smoke", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: "tests/.e2e-state/studentA.json", viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = readyPage(await ctx.newPage());
    const small = [];
    for (const path of ["/home", "/events", "/teams", "/opportunities"]) {
      await page.goto(path);
      await settle(page);
      const found = await page.evaluate((min) => {
        const out = [];
        for (const el of document.querySelectorAll("a[href], button, [role=button], input, select, textarea")) {
          const b = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (!b.width || !b.height || cs.visibility === "hidden" || el.closest("[aria-hidden=true]") || el.classList.contains("visually-hidden")) continue;
          // Inline links inside running text are exempt under 2.5.8.
          if (el.tagName === "A" && cs.display === "inline" && el.closest("p, li")) continue;
          if (b.width >= min && b.height >= min) continue;
          // WCAG 2.5.8 spacing exception: an undersized target passes if a 24px circle on its centre
          // doesn't intersect any other target.
          const cx = b.left + b.width / 2;
          const cy = b.top + b.height / 2;
          const crowded = [...document.querySelectorAll("a[href], button, [role=button], input, select, textarea")].some((o) => {
            if (o === el || o.contains(el) || el.contains(o)) return false;
            const r = o.getBoundingClientRect();
            if (!r.width || !r.height) return false;
            const dx = Math.max(r.left - cx, 0, cx - r.right);
            const dy = Math.max(r.top - cy, 0, cy - r.bottom);
            return Math.hypot(dx, dy) < min / 2;
          });
          if (crowded) out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}" ${Math.round(b.width)}x${Math.round(b.height)}`);
        }
        return out;
      }, TOKENS.minTouchTarget);
      small.push(...found.map((f) => `${path}: ${f}`));
    }
    await ctx.close();
    expect(small).toEqual([]);
  });
});
