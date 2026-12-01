// Application security checks against the isolated environment (F22). Authorized testing only.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "../fixtures.js";
import { AUTH_SECRET, BASE_URL } from "../../e2e-env/config.mjs";

const MEMBER_WRITES = [
  ["/api/profile", { values: {} }],
  ["/api/posts", { kind: "text", text: "x" }],
  ["/api/teams", { values: {} }],
  ["/api/connections", { action: "request", userId: "0".repeat(24) }],
  ["/api/notifications", { action: "readAll" }],
  ["/api/messages", { action: "send", kind: "direct", id: "0".repeat(24), text: "x" }],
  ["/api/quizzes/000000000000000000000000", { action: "start" }],
  ["/api/dsa/000000000000000000000000", { action: "draft", language: "java", code: "" }],
  ["/api/events/000000000000000000000000", { action: "register" }],
  ["/api/hackathons/000000000000000000000000", { action: "register" }],
  ["/api/judge/evaluations", {}],
];
const ADMIN_WRITES = ["/api/admin/roles", "/api/admin/features", "/api/admin/items/announcements", "/api/admin/quizzes", "/api/admin/dsa", "/api/admin/reports/000000000000000000000000", "/api/admin/college-requests/000000000000000000000000"];

test.describe("access control", () => {
  test("every member write refuses anonymous callers with 401 and no field details @smoke", async ({ api }) => {
    for (const [url, body] of MEMBER_WRITES) {
      const r = await api.anon.post(url, body);
      expect(r.status, url).toBe(401);
      expect(r.json?.error?.fields, url).toBeUndefined();
    }
  });

  test("every admin write refuses students with 403 and no field details", async ({ api }) => {
    const s = await api.as("studentA");
    for (const url of ADMIN_WRITES) {
      const r = await s.post(url, { garbage: true });
      expect(r.status, url).toBe(403);
      expect(r.json?.error?.fields, url).toBeUndefined();
    }
  });

  test("cross-site writes are blocked (CSRF) even with a valid session", async ({ playwright }) => {
    const ctx = await playwright.request.newContext({ baseURL: BASE_URL, storageState: "tests/.e2e-state/studentA.json", extraHTTPHeaders: { origin: "https://evil.example" }, ignoreHTTPSErrors: true });
    const r = await ctx.post("/api/posts", { data: { kind: "text", text: "csrf" }, failOnStatusCode: false });
    expect(r.status()).toBe(403);
    expect((await r.json()).error.code).toBe("bad_origin");
    await ctx.dispose();
  });

  test("profiles can only be written by their owner (no user id in the request)", async ({ api, fx }) => {
    const b = await api.as("studentB");
    const r = await b.post("/api/profile", { userId: fx.users.studentA.id, values: { name: "Hijack" } });
    expect(r.status).toBe(400); // strict schema: unknown key userId
  });
});

test.describe("injection", () => {
  test("NoSQL operators in login are rejected by validation @smoke", async ({ api }) => {
    for (const body of [{ email: { $gt: "" }, password: "x" }, { email: "student-a@a.e2e.test", password: { $ne: null } }, { $where: "1" }]) {
      const r = await api.anon.post("/api/account/login", body);
      expect(r.status, JSON.stringify(body)).toBe(400);
    }
  });

  test("operator-shaped ids and query strings don't reach MongoDB", async ({ api }) => {
    const a = await api.as("studentA");
    expect((await a.post("/api/posts/%7B%22%24ne%22%3Anull%7D", { action: "like" })).status).toBe(404);
    const page = await a.ctx.fetch("/opportunities?q=%24where&type[$ne]=x", { failOnStatusCode: false });
    expect(page.status()).toBe(200);
  });

  test("client-supplied scores are not accepted by quiz or judge APIs", async ({ api }) => {
    const a = await api.as("studentA");
    expect((await a.post("/api/quizzes/000000000000000000000000", { action: "submit", score: 100 })).status).toBe(400);
    expect((await a.post("/api/judge/evaluations", { submissionId: "0".repeat(24), scores: { x: 999999 }, submit: true })).status).toBe(400);
  });
});

test.describe("rate limiting", () => {
  test("posting is limited to 10 per hour per user", async ({ api }) => {
    const c = await api.as("studentC");
    const statuses = [];
    for (let i = 0; i < 12; i++) statuses.push((await c.post("/api/posts", { kind: "text", text: `rate ${i}` })).status);
    expect(statuses.filter((s) => s === 201).length).toBeLessThanOrEqual(10);
    expect(statuses).toContain(429);
  });
});

test.describe("sensitive data exposure", () => {
  test("health reports booleans only", async ({ api }) => {
    const r = await api.anon.get("/api/health");
    const text = JSON.stringify(r.json);
    expect(text).not.toMatch(/mongodb|secret|password|smtp|cloudinary:\/\//i);
  });

  test("other members' emails don't appear on profile pages", async ({ pageAs, fx }) => {
    const page = await pageAs("studentB");
    await page.goto(`/profile/${fx.users.studentA.id}`);
    const html = await page.content();
    expect(html).not.toContain(fx.users.studentA.email);
  });

  test("API responses are private, no-store", async ({ api }) => {
    const r = await api.anon.ctx.fetch("/api/health");
    expect(r.headers()["cache-control"]).toContain("no-store");
  });

  test("security headers are present on pages", async ({ api }) => {
    const r = await api.anon.ctx.fetch("/");
    const h = r.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBeTruthy();
  });

  test("no server secrets in client bundles @smoke", async () => {
    const hits = [];
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name.endsWith(".js")) {
          const src = readFileSync(full, "utf8");
          if (src.includes(AUTH_SECRET) || /mongodb(\+srv)?:\/\//.test(src) || /cloudinary:\/\/[^"'\s]+:[^"'\s]+@/.test(src)) hits.push(full);
        }
      }
    };
    walk(".next-e2e/static");
    expect(hits).toEqual([]);
  });
});
