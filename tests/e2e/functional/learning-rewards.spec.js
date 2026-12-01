// Personalized Learning, rewards, notifications, messages, profile (F22).
import { test, expect } from "../fixtures.js";
import { completeProfile } from "../helpers/data.js";
import { uid } from "../helpers/env.js";
import { periodOf } from "../../../src/lib/shared/periods.js";

test.describe("personalized learning", () => {
  test("the learning page renders without inventing an analysis @smoke", async ({ pageAs }) => {
    const page = await pageAs("studentC");
    const res = await page.goto("/learning");
    expect(res.status()).toBe(200);
    await expect(page.locator("main")).not.toContainText(/Estimated ATS match\s*\d+%/);
  });

  test("a non-PDF/DOCX résumé is refused, with no analysis created", async ({ api }) => {
    const c = await api.as("studentC");
    const r = await c.ctx.post("/api/learning/resumes", {
      multipart: { file: { name: "resume.txt", mimeType: "text/plain", buffer: Buffer.from("plain text resume ".repeat(20)) } },
      failOnStatusCode: false,
    });
    expect(r.status()).toBe(415);
    const a = await c.post("/api/learning/analyses", { resumeId: "0".repeat(24), requestId: "00000000-0000-4000-8000-000000000000", target: { mode: "template", templateKey: "x" } });
    expect(a.status).toBeGreaterThanOrEqual(400);
    expect(a.status).toBeLessThan(500);
  });

  test("a PDF-looking file with no text is refused as unreadable", async ({ api }) => {
    const c = await api.as("studentC");
    const r = await c.ctx.post("/api/learning/resumes", {
      multipart: { file: { name: "r.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") } },
      failOnStatusCode: false,
    });
    expect(r.status()).toBe(422);
  });
});

test.describe.serial("monthly rewards", () => {
  const period = periodOf();
  const title = uid("Reward");

  test("students can't create rewards", async ({ api }) => {
    const r = await (await api.as("studentA")).post(`/api/admin/rewards/${period}`, { action: "save", values: { title, description: "Test-only reward description.", eligibility: "Test-only eligibility text." } });
    expect(r.status).toBe(403);
  });

  test("admin saves and publishes this month's reward; students see it @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const s = await admin.post(`/api/admin/rewards/${period}`, { action: "save", values: { title, description: "Test-only reward description.", eligibility: "Test-only eligibility text." } });
    expect(s.status, JSON.stringify(s.json)).toBe(200);
    expect((await admin.post(`/api/admin/rewards/${period}`, { action: "publish" })).status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/rewards");
    await expect(page.getByText(title).first()).toBeVisible();
  });

  test("standings for a month that hasn't ended can't be frozen (BUG-E2E-RANK-01)", async ({ api }) => {
    const r = await (await api.as("admin")).post(`/api/admin/rewards/${period}`, { action: "publishStandings" });
    expect(r.status).toBe(422);
    expect(r.json.error.code).toBe("month_not_over");
  });
});

test.describe("profile, notifications, messages", () => {
  test("profile edits persist across reloads and show on the public profile @smoke", async ({ api, pageAs, fx }) => {
    const c = await api.as("studentC");
    const about = uid("About");
    await completeProfile(c, { name: "E2E Student C", about, skills: ["Python", "SQL"] });
    const page = await pageAs("studentB");
    await page.goto(`/profile/${fx.users.studentC.id}`);
    await expect(page.getByText(about)).toBeVisible();
    await expect(page.getByText("Python").first()).toBeVisible();
  });

  test("invalid profile input is rejected with field messages", async ({ api }) => {
    const r = await (await api.as("studentC")).post("/api/profile", { values: { name: "", program: "", gradYear: "1800", city: "", about: "", github: "not a link", linkedin: "", skills: [], achievements: [], projects: [], certificates: [] } });
    expect(r.status).toBe(400);
    expect(r.json.error.fields).toBeTruthy();
  });

  test("mark-all-read clears the unread badge", async ({ api, pageAs }) => {
    const a = await api.as("studentA");
    expect((await a.post("/api/notifications", { action: "readAll" })).status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/home");
    await expect(page.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();
  });

  test("a message request to a stranger is one message, then waits for acceptance", async ({ api, fx }) => {
    const c = await api.as("studentC");
    const first = await c.post("/api/messages", { action: "send", kind: "direct", id: fx.users.organizer.id, text: "Hello from E2E" });
    expect([200, 201]).toContain(first.status);
    const second = await c.post("/api/messages", { action: "send", kind: "direct", id: fx.users.organizer.id, text: "Second message" });
    expect(second.status).toBeGreaterThanOrEqual(400);
    const o = await api.as("organizer");
    const inbox = await o.get("/api/messages");
    expect(inbox.status).toBe(200);
    expect(JSON.stringify(inbox.json)).toContain("Hello from E2E");
  });

  test("you can't message yourself or read someone else's thread", async ({ api, fx }) => {
    const a = await api.as("studentA");
    expect((await a.post("/api/messages", { action: "send", kind: "direct", id: fx.users.studentA.id, text: "me" })).status).toBeGreaterThanOrEqual(400);
    const t = await a.get(`/api/messages?kind=team&id=${"0".repeat(24)}`);
    expect(t.status).toBe(404);
  });
});
