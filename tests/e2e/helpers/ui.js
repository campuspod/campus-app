// Measurable UI assertions (computed styles, boxes, overflow). Values come from src/styles/_tokens.scss.
import { expect } from "@playwright/test";
import { BASE_URL } from "../../e2e-env/config.mjs";

/** Design tokens the assertions compare against (see src/styles/_tokens.scss, docs/DESIGN.md). */
export const TOKENS = {
  topBarHeight: 60,
  sidebarWidth: 248,
  breakpointMd: 900,
  minTouchTarget: 24, // WCAG 2.2 AA 2.5.8 minimum target size
};

export const VIEWPORTS = [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];

/** No horizontal page scroll. Returns offending elements (wider than the viewport) for the report. */
export async function expectNoHorizontalOverflow(page, label = "", { soft = false } = {}) {
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const offenders = [];
    for (const el of document.querySelectorAll("body *")) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      if (b.right > vw + 1 || b.left < -1) {
        // Ignore children of horizontally scrollable strips (intentional, e.g. the mobile tab row).
        let p = el.parentElement;
        let scrollable = false;
        while (p && p !== document.body) {
          const cs = getComputedStyle(p);
          if (/(auto|scroll|hidden|clip)/.test(cs.overflowX) && p.getBoundingClientRect().right <= vw + 1) {
            scrollable = true;
            break;
          }
          p = p.parentElement;
        }
        if (!scrollable && getComputedStyle(el).position !== "fixed") offenders.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}.${[...el.classList].slice(0, 2).join(".")} right=${Math.round(b.right)}`);
      }
    }
    return { scrollWidth: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 5) };
  });
  (soft ? expect.soft : expect)(r.scrollWidth, `${label} horizontal overflow; offenders: ${r.offenders.join(", ")}`).toBeLessThanOrEqual(r.vw + 1);
  return r;
}

export async function computed(locator, props) {
  return locator.evaluate((el, names) => {
    const cs = getComputedStyle(el);
    return Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(n)]));
  }, props);
}

/** Sets the saved theme exactly as the toggle does (the cp-theme cookie). Reload or navigate afterwards. */
export async function setTheme(context, theme) {
  await context.addCookies([{ name: "cp-theme", value: theme, url: BASE_URL }]);
}

/** Wait for fonts and settle animations before measuring or capturing. */
export async function settle(page) {
  await page.evaluate(() => document.fonts?.ready);
  await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}" }).catch(() => {});
}
