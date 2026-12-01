// Events E2E (F22): organizer creates + publishes; students discover, register (capacity), cancel.
import { test, expect } from "../fixtures.js";
import { eventValues } from "../helpers/data.js";

test.describe.serial("events", () => {
  let eventId;
  const values = eventValues({ capacity: 1 });

  test("students can't create events", async ({ api }) => {
    const r = await (await api.as("studentA")).post("/api/organizer/events", { values: eventValues() });
    expect(r.status).toBe(403);
  });

  test("organizer creates a draft that students can't see yet @smoke", async ({ api, pageAs }) => {
    const o = await api.as("organizer");
    const r = await o.post("/api/organizer/events", { values });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    eventId = r.json.id;
    const page = await pageAs("studentA");
    await page.goto("/events");
    await expect(page.getByText(values.title)).toHaveCount(0);
    expect((await (await api.as("studentA")).post(`/api/events/${eventId}`, { action: "register" })).status).toBeGreaterThanOrEqual(400);
  });

  test("another organizer's student account can't publish it", async ({ api }) => {
    expect((await (await api.as("studentB")).post(`/api/organizer/events/${eventId}`, { action: "publish" })).status).toBe(403);
  });

  test("published event appears; a student registers through the UI", async ({ api, pageAs }) => {
    expect((await (await api.as("organizer")).post(`/api/organizer/events/${eventId}`, { action: "publish" })).status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto(`/events?q=${encodeURIComponent(values.title)}`);
    await expect(page.getByText(values.title).first()).toBeVisible();
    await page.goto(`/events/${eventId}`);
    const done = page.waitForResponse((r) => r.url().includes(`/api/events/${eventId}`));
    await page.getByRole("button", { name: /^Register/ }).first().click();
    expect((await done).status()).toBe(200);
    await expect(page.getByText(/You're registered/i).first()).toBeVisible();
  });

  test("capacity is enforced on the server", async ({ api }) => {
    const r = await (await api.as("studentB")).post(`/api/events/${eventId}`, { action: "register" });
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
  });

  test("cancelling frees the seat for someone else", async ({ api }) => {
    expect((await (await api.as("studentA")).post(`/api/events/${eventId}`, { action: "cancel" })).status).toBe(200);
    expect((await (await api.as("studentB")).post(`/api/events/${eventId}`, { action: "register" })).status).toBe(200);
  });
});
