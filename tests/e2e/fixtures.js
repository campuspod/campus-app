// Shared Playwright fixtures: a signed-in page/request per role, from the setup project's storage states.
import { test as base, expect, request as pwRequest } from "@playwright/test";
import { BASE_URL } from "../e2e-env/config.mjs";
import { fixtures, statePath } from "./helpers/env.js";

/** API client for a role: real session cookies + same-origin header (the app's CSRF check). */
async function apiFor(role) {
  const ctx = await pwRequest.newContext({
    baseURL: BASE_URL,
    storageState: role ? statePath(role) : undefined,
    extraHTTPHeaders: { origin: BASE_URL },
    ignoreHTTPSErrors: true,
  });
  const call = async (method, url, body) => {
    const res = await ctx.fetch(url, { method, data: body, failOnStatusCode: false });
    let json = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    return { status: res.status(), json, res };
  };
  return {
    ctx,
    get: (url) => call("GET", url),
    post: (url, body) => call("POST", url, body ?? {}),
    del: (url) => call("DELETE", url),
    dispose: () => ctx.dispose(),
  };
}

/**
 * page.goto that also waits for the network to settle, so the client bundle has hydrated before a
 * test types (slower engines like WebKit otherwise lose input typed before hydration).
 */
export function readyPage(page) {
  const goto = page.goto.bind(page);
  page.goto = async (url, options) => {
    const res = await goto(url, options);
    await page.waitForLoadState("networkidle").catch(() => {});
    return res;
  };
  return page;
}

export const test = base.extend({
  page: async ({ page }, use) => use(readyPage(page)),
  fx: async ({}, use) => use(fixtures()),
  /** api.as("studentA").post(...) ; api.anon.post(...) */
  api: async ({}, use) => {
    const made = [];
    const cache = {};
    const as = async (role) => {
      if (!cache[role]) {
        cache[role] = await apiFor(role);
        made.push(cache[role]);
      }
      return cache[role];
    };
    const anon = await apiFor(null);
    made.push(anon);
    await use({ as, anon });
    for (const c of made) await c.dispose();
  },
  /** Opens a new browser context signed in as `role`. */
  pageAs: async ({ browser }, use) => {
    const contexts = [];
    await use(async (role, options = {}) => {
      const context = await browser.newContext({ storageState: role ? statePath(role) : undefined, ...options });
      contexts.push(context);
      return readyPage(await context.newPage());
    });
    for (const c of contexts) await c.close();
  },
});

export { expect };
