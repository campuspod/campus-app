// Signs each test-only role in once through the real login API and saves its session.
import { test as setup, expect } from "@playwright/test";
import { BASE_URL } from "../../e2e-env/config.mjs";
import { ROLES, fixtures, statePath } from "../helpers/env.js";

setup("isolated environment is healthy @smoke", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.services).toMatchObject({ database: true, auth: true, email: false, images: false, judge: false });
});

for (const role of ROLES) {
  setup(`sign in ${role} @smoke`, async ({ playwright }) => {
    const user = fixtures().users[role];
    const ctx = await playwright.request.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { origin: BASE_URL }, ignoreHTTPSErrors: true });
    const res = await ctx.post("/api/account/login", { data: { email: user.email, password: user.password } });
    expect(res.status(), `login ${role}`).toBe(200);
    await ctx.storageState({ path: statePath(role) });
    await ctx.dispose();
  });
}
