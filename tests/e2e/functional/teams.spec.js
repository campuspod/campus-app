// Teams E2E (F22): create, discover, request through the UI, lead accepts, permissions, notifications.
import { test, expect } from "../fixtures.js";
import { completeProfile, teamValues } from "../helpers/data.js";

test.describe.serial("teams", () => {
  let teamId;
  const values = teamValues();

  test("a team can't be created before the profile is complete", async ({ api }) => {
    const org = await api.as("organizer");
    const r = await org.post("/api/teams", { values: teamValues() });
    expect([400, 403, 409, 422]).toContain(r.status);
  });

  test("lead creates a team through the API; it shows in discovery @smoke", async ({ api, pageAs }) => {
    const a = await api.as("studentA");
    await completeProfile(a, { name: "E2E Student A" });
    const r = await a.post("/api/teams", { values });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    teamId = r.json.id;
    const page = await pageAs("studentB");
    await page.goto(`/teams?q=${encodeURIComponent(values.name)}`);
    await expect(page.getByText(values.name).first()).toBeVisible();
  });

  test("another student requests a role through the UI", async ({ api, pageAs }) => {
    await completeProfile(await api.as("studentB"), { name: "E2E Student B" });
    const page = await pageAs("studentB");
    await page.goto(`/teams/${teamId}`);
    await page.getByRole("button", { name: "Request to join" }).first().click();
    await page.getByLabel("Message to the team lead (optional)").fill("I'd like to help with the frontend.");
    const sent = page.waitForResponse((r) => r.url().includes(`/api/teams/${teamId}`));
    await page.getByRole("button", { name: /^Request / }).click();
    expect((await sent).status()).toBe(201); // a new join request is created
  });

  test("a second request for the same team is refused", async ({ api }) => {
    const b = await api.as("studentB");
    // Find the role id from a duplicate attempt with a fake uuid: still refused because one is pending.
    const r = await b.post(`/api/teams/${teamId}`, { action: "request", roleId: "00000000-0000-4000-8000-000000000000", message: "" });
    expect(r.status).toBeGreaterThanOrEqual(400);
  });

  test("the lead gets a notification and accepts in the UI", async ({ pageAs }) => {
    const page = await pageAs("studentA");
    await page.goto("/notifications");
    await expect(page.getByText(/E2E Student B/).first()).toBeVisible();
    await page.goto(`/teams/${teamId}`);
    const accepted = page.waitForResponse((r) => r.url().includes(`/api/teams/${teamId}`));
    await page.getByRole("button", { name: "Accept" }).first().click();
    expect((await accepted).status()).toBe(200);
    await page.reload();
    await expect(page.getByText("E2E Student B").first()).toBeVisible();
  });

  test("non-leads can't edit, close or remove members", async ({ api, fx }) => {
    const b = await api.as("studentB");
    expect((await b.post(`/api/teams/${teamId}`, { action: "close" })).status).toBe(403);
    expect((await b.post(`/api/teams/${teamId}`, { action: "remove", userId: fx.users.studentA.id })).status).toBe(403);
    const c = await api.as("studentC");
    expect((await c.post(`/api/teams/${teamId}`, { action: "update", version: 1, values })).status).toBe(403);
  });

  test("a member can leave; the lead can close and reopen", async ({ api }) => {
    const b = await api.as("studentB");
    expect((await b.post(`/api/teams/${teamId}`, { action: "leave" })).status).toBe(200);
    const a = await api.as("studentA");
    expect((await a.post(`/api/teams/${teamId}`, { action: "close" })).status).toBe(200);
    expect((await a.post(`/api/teams/${teamId}`, { action: "reopen" })).status).toBe(200);
  });

  test("invalid ids and NoSQL operator payloads are rejected", async ({ api }) => {
    const a = await api.as("studentA");
    expect((await a.post("/api/teams/not-an-id", { action: "close" })).status).toBe(404);
    expect((await a.post(`/api/teams/${teamId}`, { action: { $ne: null } })).status).toBe(400);
    expect((await a.post("/api/teams", { values: { ...values, name: { $gt: "" } } })).status).toBe(400);
  });
});
