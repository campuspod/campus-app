// Authentication E2E (F22). Real UI + real API on the isolated database.
// Blocked by design in this environment: sending email codes needs SMTP (SMTP_URL is empty), so the
// full register / reset-password flows are verified only up to their explicit "unavailable" state.
import { test, expect, readyPage } from "../fixtures.js";
import { BASE_URL } from "../../e2e-env/config.mjs";

test.describe("login", () => {
  test("valid credentials sign in through the form and land on /home @smoke", async ({ browser, fx }) => {
    const ctx = await browser.newContext();
    const page = readyPage(await ctx.newPage());
    await page.goto("/login");
    // WebKit can hydrate after the first keystrokes and reset a field; refill until both values stick.
    await expect(async () => {
      await page.getByLabel("College email").fill(fx.users.studentB.email);
      await page.getByLabel("Password", { exact: true }).fill(fx.users.studentB.password);
      await expect(page.getByLabel("College email")).toHaveValue(fx.users.studentB.email, { timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await page.getByRole("button", { name: /^Log in/ }).click();
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
    await ctx.close();
  });

  test("wrong password shows one generic message and stays signed out", async ({ browser, fx }) => {
    const ctx = await browser.newContext();
    const page = readyPage(await ctx.newPage());
    await page.goto("/login");
    await page.getByLabel("College email").fill(fx.users.studentC.email);
    await page.getByLabel("Password", { exact: true }).fill("definitely-not-the-password");
    await page.getByRole("button", { name: /^Log in/ }).click();
    await expect(page.getByText("That email and password don't match.")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    const health = await ctx.request.get("/api/account/login");
    expect(health.status()).toBe(405);
    await ctx.close();
  });

  test("unknown email gets the same message (no account enumeration)", async ({ api }) => {
    const r = await api.anon.post("/api/account/login", { email: "nobody@a.e2e.test", password: "whatever-123456" });
    expect(r.status).toBe(401);
    expect(r.json.error.message).toBe("That email and password don't match.");
  });

  test("a protected page sends you to login and back afterwards", async ({ browser, fx }) => {
    const ctx = await browser.newContext();
    const page = readyPage(await ctx.newPage());
    await page.goto("/teams");
    await expect(page).toHaveURL(/\/login\?next=%2Fteams/);
    await page.getByLabel("College email").fill(fx.users.studentC.email);
    await page.getByLabel("Password", { exact: true }).fill(fx.users.studentC.password);
    await page.getByRole("button", { name: /^Log in/ }).click();
    await expect(page).toHaveURL(/\/teams$/);
    await ctx.close();
  });

  test("an open redirect in ?next= is ignored", async ({ browser, fx }) => {
    const ctx = await browser.newContext();
    const page = readyPage(await ctx.newPage());
    await page.goto("/login?next=//evil.example/steal");
    await page.getByLabel("College email").fill(fx.users.studentB.email);
    await page.getByLabel("Password", { exact: true }).fill(fx.users.studentB.password);
    await page.getByRole("button", { name: /^Log in/ }).click();
    await expect(page).toHaveURL(/localhost:3197\/home$/);
    await ctx.close();
  });
});

test.describe("logout and sessions", () => {
  test("logout clears the session; protected pages redirect again", async ({ browser, fx, playwright }) => {
    // Own session so the shared studentA state stays valid for other suites.
    const req = await playwright.request.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { origin: BASE_URL }, ignoreHTTPSErrors: true });
    expect((await req.post("/api/account/login", { data: { email: fx.users.studentC.email, password: fx.users.studentC.password } })).status()).toBe(200);
    expect((await req.fetch("/home", { maxRedirects: 0 })).status()).toBe(200);
    expect((await req.post("/api/account/logout")).status()).toBe(200);
    const after = await req.fetch("/home", { maxRedirects: 0, failOnStatusCode: false });
    expect(after.status()).toBe(307);
    expect((await req.post("/api/profile", { data: { values: {} } })).status()).toBe(401);
    await req.dispose();
    expect(browser).toBeTruthy();
  });

  test("a forged session cookie is rejected", async ({ playwright }) => {
    const req = await playwright.request.newContext({
      baseURL: BASE_URL,
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: { origin: BASE_URL, cookie: "__Secure-better-auth.session_token=forged.value; better-auth.session_token=forged.value" },
    });
    expect((await req.post("/api/teams", { data: { values: {} } })).status()).toBe(401);
    expect((await req.fetch("/home", { maxRedirects: 0, failOnStatusCode: false })).status()).not.toBe(200);
    await req.dispose();
  });

  test("Better Auth's own endpoints are not exposed beyond session/sign-out", async ({ api }) => {
    for (const p of ["/api/auth/sign-up/email", "/api/auth/sign-in/email", "/api/auth/update-user", "/api/auth/change-email", "/api/auth/delete-user"]) {
      expect((await api.anon.post(p, { email: "x@a.e2e.test", password: "x".repeat(12) })).status, p).toBe(404);
    }
  });
});

test.describe("registration and password reset (SMTP not configured here)", () => {
  test("sending a registration code says email is unavailable instead of pretending @smoke", async ({ api }) => {
    const r = await api.anon.post("/api/account/register/send-code", { email: "new-student@a.e2e.test" });
    expect(r.status).toBe(503);
    expect(r.json.error).toMatchObject({ code: "service_unavailable", service: "email" });
  });

  test("the register page shows the unavailable state, not a fake success", async ({ page }) => {
    await page.goto("/register");
    const email = page.getByLabel(/college email/i).first();
    await email.fill("new-student@a.e2e.test");
    await page.getByRole("button", { name: /send|code|continue/i }).first().click();
    await expect(page.getByText(/email delivery isn't configured|can't send email codes/i)).toBeVisible();
  });

  test("verify-code and complete refuse without a real challenge", async ({ api }) => {
    const v = await api.anon.post("/api/account/register/verify-code", { email: "new-student@a.e2e.test", code: "123456" });
    expect([400, 401, 404, 409, 410, 422, 503]).toContain(v.status);
    expect(v.status).not.toBe(200);
    const c = await api.anon.post("/api/account/register/complete", { email: "new-student@a.e2e.test", password: "Valid-password-123" });
    expect(c.status).not.toBe(200);
    expect(c.status).not.toBe(201);
  });

  test("password reset request is explicit about email being unavailable", async ({ api }) => {
    const r = await api.anon.post("/api/account/password/request", { email: "student-a@a.e2e.test" });
    expect(r.status).toBe(503);
    expect(r.json.error.service).toBe("email");
  });

  test("invalid email formats are rejected by validation", async ({ api }) => {
    for (const email of ["not-an-email", "a@", "@b.test", "x y@a.e2e.test"]) {
      const r = await api.anon.post("/api/account/login", { email, password: "whatever-123456" });
      expect(r.status, email).toBe(400);
    }
  });
});
