// Route discovery + access matrix for every static page route, per role (F22).
// Routes are discovered from src/app at run time, so new pages are covered automatically.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "../fixtures.js";
import { PROTECTED_PREFIXES, PUBLIC_ROUTES } from "../../../src/lib/shared/site.js";

function discover(dir = "src/app", segs = []) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name.startsWith("_") || name === "api") continue;
      out.push(...discover(full, /^\(.*\)$/.test(name) ? segs : [...segs, name]));
    } else if (name === "page.js") {
      out.push("/" + segs.join("/"));
    }
  }
  return out;
}

const ALL = discover().map((p) => (p === "/" ? "/" : p.replace(/\/$/, ""))).sort();
const STATIC = ALL.filter((p) => !p.includes("["));
const DYNAMIC = ALL.filter((p) => p.includes("["));
const isProtected = (p) => PROTECTED_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
const ADMIN = (p) => p === "/admin" || p.startsWith("/admin/");
const ORGANIZER = (p) => p === "/organizer" || p.startsWith("/organizer/");
const FACULTY = (p) => p === "/college" || p.startsWith("/college/");
// Intentional redirects (src/app/(app)/profile/page.js, src/app/(app)/search/page.js).
const REDIRECTS = { "/profile": /^\/profile\/[a-f0-9]{24}$/, "/search": /^\/students$/ };

test.describe("route discovery", () => {
  test("finds the app's pages @smoke", async () => {
    expect(STATIC.length).toBeGreaterThan(40);
    test.info().annotations.push({ type: "routes", description: `${STATIC.length} static + ${DYNAMIC.length} dynamic page routes` });
  });
});

test.describe("signed out", () => {
  for (const path of STATIC) {
    test(`GET ${path}`, async ({ api }) => {
      const { res, status } = await api.anon.get(path).then(async (r) => r);
      // Request contexts follow redirects by default; read the first hop instead.
      const first = await api.anon.ctx.fetch(path, { maxRedirects: 0, failOnStatusCode: false });
      if (isProtected(path)) {
        expect(first.status(), path).toBe(307);
        expect(first.headers().location, path).toContain(`/login?next=${encodeURIComponent(path)}`);
      } else {
        expect(status, path).toBeLessThan(500);
        if (PUBLIC_ROUTES.includes(path)) expect(status).toBe(200);
      }
      expect(res).toBeTruthy();
    });
  }
});

test.describe("student", () => {
  for (const path of STATIC.filter(isProtected)) {
    test(`GET ${path}`, async ({ api }) => {
      const a = await api.as("studentA");
      const r = await a.ctx.fetch(path, { maxRedirects: 0, failOnStatusCode: false });
      if (REDIRECTS[path]) {
        expect(r.status(), path).toBe(307);
        expect(new URL(r.headers().location, "http://x").pathname, path).toMatch(REDIRECTS[path]);
      } else if (ADMIN(path) || ORGANIZER(path) || FACULTY(path)) {
        expect(r.status(), `${path} must not be reachable by a student`).toBe(404);
      } else {
        expect(r.status(), path).toBe(200);
        const html = await r.text();
        expect(html, `${path} rendered an error panel`).not.toContain("Couldn&#x27;t load this");
      }
    });
  }
});

test.describe("organizer and admin", () => {
  for (const path of STATIC.filter(ORGANIZER)) {
    test(`organizer GET ${path}`, async ({ api }) => {
      const o = await api.as("organizer");
      const r = await o.ctx.fetch(path, { maxRedirects: 0, failOnStatusCode: false });
      expect(r.status(), path).toBe(200);
    });
  }
  for (const path of STATIC.filter(ADMIN)) {
    test(`admin GET ${path}`, async ({ api }) => {
      const a = await api.as("admin");
      const r = await a.ctx.fetch(path, { maxRedirects: 0, failOnStatusCode: false });
      expect(r.status(), path).toBe(200);
      expect(await r.text(), `${path} rendered an error panel`).not.toContain("Couldn&#x27;t load this");
    });
  }
});

test("unknown routes are a real 404 @smoke", async ({ api }) => {
  const r = await api.anon.ctx.fetch("/this-route-does-not-exist", { failOnStatusCode: false });
  expect(r.status()).toBe(404);
});
