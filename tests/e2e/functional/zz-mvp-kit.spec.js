// MVP Kit sections F23–F30 end to end (runs last so it doesn't change earlier specs' "current" quiz).
// Every record is test-only, created through the real APIs on the isolated database.
import { test, expect } from "../fixtures.js";
import { fixtures, uid } from "../helpers/env.js";
import { opportunityValues } from "../helpers/data.js";
import { BASE_URL } from "../../e2e-env/config.mjs";
import { request as pwRequest } from "@playwright/test";

const DAY = 86_400_000;

test.describe.serial("MVP Kit sections", () => {
  const topic = "Hashing";
  let quizId;
  let oppId;
  let questionTitle;

  test("F23 My Skills: a submitted quiz becomes skill evidence @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const c = await admin.post("/api/admin/quizzes", {
      values: {
        title: uid("Quiz"),
        topic,
        kind: "weekly",
        tags: [],
        durationMin: 10,
        opensAt: new Date(Date.now() - 60_000).toISOString(),
        closesAt: new Date(Date.now() + DAY).toISOString(),
        questions: ["q1", "q2", "q3"].map((id) => ({ id, prompt: `E2E hashing question ${id}?`, options: [{ id: "a", text: "Right" }, { id: "b", text: "Wrong" }], correctOptionId: "a", explanation: "" })),
      },
    });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    quizId = c.json.id;
    expect((await admin.post(`/api/admin/quizzes/${quizId}`, { action: "publish" })).status).toBe(200);
    const a = await api.as("studentA");
    expect((await a.post(`/api/quizzes/${quizId}`, { action: "start" })).status).toBe(200);
    expect((await a.post(`/api/quizzes/${quizId}`, { action: "submit", answers: { q1: "a", q2: "a", q3: "b" } })).status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/skills");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("on your own");
    await expect(page.getByRole("heading", { name: "Hashing", level: 3 })).toBeVisible();
    await expect(page.getByText("2/3 independent items correct")).toBeVisible();
    await expect(page.getByText(/Overall index hidden until 70% coverage/)).toBeVisible();
  });

  test("F24 Revision: nothing is due on the same day; early answers are refused", async ({ api, pageAs }) => {
    const page = await pageAs("studentA");
    await page.goto("/revision");
    await expect(page.getByText(/You're all caught up|Due now/)).toBeVisible();
    const r = await (await api.as("studentA")).post("/api/revision", { item: `quiz:${quizId}:q1`, optionId: "a" });
    expect(r.status, JSON.stringify(r.json)).toBe(409);
    expect(r.json.error.code).toBe("not_due");
    const other = await (await api.as("studentC")).post("/api/revision", { item: `quiz:${quizId}:q1`, optionId: "a" });
    expect(other.status).toBe(404);
  });

  test("F25 Study Plan: consent, a plan within the minutes, tick and rebuild @smoke", async ({ api, pageAs }) => {
    const noConsent = await (await api.as("studentA")).post("/api/plan", { action: "settings", values: { goal: { template: "software-engineer", track: "internship" }, dailyMinutes: 60, days: [0, 1, 2, 3, 4, 5, 6], deadline: null, languages: [], consent: false } });
    expect(noConsent.status).toBe(400);
    const page = await pageAs("studentA");
    await page.goto("/plan");
    await page.getByLabel("Goal role").selectOption("software-engineer");
    await page.getByLabel("Minutes per study day").fill("60");
    for (const d of ["Sat", "Sun"]) await page.getByLabel(d, { exact: true }).check();
    await page.getByLabel(/Use my quiz, DSA, revision and learning records/).check();
    await page.getByRole("button", { name: "Build my plan" }).click();
    await expect(page.getByRole("heading", { name: "Today's plan" })).toBeVisible();
    const summary = page.getByText(/of \d+ done · \d+ of 60 minutes planned · version 1/);
    await expect(summary).toBeVisible();
    const minutes = Number((await summary.textContent()).match(/(\d+) of 60 minutes/)[1]);
    expect(minutes).toBeLessThanOrEqual(60);
    await page.locator("li input[type=checkbox]").first().check();
    await page.getByRole("button", { name: "Rebuild today's plan" }).click();
    await expect(page.getByText(/version 2/)).toBeVisible();
    await expect(page.locator("li input[type=checkbox]").first()).toBeChecked();
  });

  test("F26 eligibility: eligible, unknown, and self-reported tracking @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const values = opportunityValues({ minCgpa: "7", branches: "cse", batches: "", maxBacklogs: "" });
    const c = await admin.post("/api/admin/items/opportunities", { values });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    oppId = c.json.id;
    expect((await admin.post(`/api/admin/items/opportunities/${oppId}`, { action: "publish", version: c.json.version })).status).toBe(200);

    const page = await pageAs("studentA");
    await page.goto("/opportunities");
    await page.getByText("Your eligibility details").click();
    await page.getByLabel("CGPA (out of 10)").fill("8.1");
    await page.getByLabel("Branch").selectOption("cse");
    await page.getByRole("button", { name: "Save details" }).click();
    await expect(page.getByText(/Saved\. Eligibility on each posting/)).toBeVisible();
    await page.reload();
    const card = page.locator("li", { hasText: values.title });
    await expect(card.getByText("Eligible", { exact: true })).toBeVisible();

    const c3 = await pageAs("studentC");
    await c3.goto(`/opportunities/${oppId}`);
    await expect(c3.getByText("Eligibility unknown")).toBeVisible();
    await expect(c3.getByText("Add your CGPA to check this.")).toBeVisible();

    await page.goto(`/opportunities/${oppId}`);
    await page.getByRole("button", { name: "Mark as Interested" }).click();
    await expect(page.getByText("Stage:")).toContainText("Interested");
    await page.getByRole("button", { name: "Mark as Applied" }).click();
    await expect(page.getByText("Stage:")).toContainText("Applied");
    await expect(page.getByText("Self-reported").first()).toBeVisible();
    const skip = await (await api.as("studentA")).post("/api/opportunities", { action: "track", opportunityId: oppId, stage: "offer" });
    expect(skip.status).toBe(400);
    const forged = await (await api.as("studentA")).post("/api/opportunities", { action: "track", opportunityId: oppId, stage: "offer", reason: "test", verified: true });
    expect(forged.status).toBe(400);
  });

  test("F28 placement office: verification request, faculty verifies; other roles refused @smoke", async ({ api, pageAs }) => {
    const page = await pageAs("studentA");
    await page.goto(`/opportunities/${oppId}`);
    await page.getByRole("button", { name: "Ask my placement office to verify" }).click();
    await expect(page.getByText("Verification requested")).toBeVisible();

    expect((await (await api.as("studentA")).post("/api/college/placement", { action: "preview", csv: "x" })).status).toBe(403);
    expect((await (await api.as("admin")).post("/api/college/placement", { action: "preview", csv: "x" })).status).toBe(403);

    const fac = await pageAs("faculty");
    await fac.goto("/college/placement");
    await expect(fac.getByRole("heading", { name: /Verification requests \(1\)/ })).toBeVisible();
    await expect(fac.getByText(fixtures().users.studentA.name)).toBeVisible();
    await fac.getByLabel("Evidence note").fill("E2E evidence seen");
    await fac.getByRole("button", { name: "Verify" }).click();
    await expect(fac.getByText("No verification requests right now.")).toBeVisible();
    await expect(fac.getByRole("heading", { name: "Application funnel" })).toBeVisible();
    await expect(fac.getByText("<10").first()).toBeVisible();

    await page.reload();
    await expect(page.getByText("Verified by placement office")).toBeVisible();
  });

  test("F28 CSV drives: preview errors, then an all-or-nothing import for one college only", async ({ api, pageAs }) => {
    const fac = await api.as("faculty");
    const header = "external_id,title,organization,type,work_mode,location,apply_link,source_link,apply_by,description";
    const by = new Date(Date.now() + 5 * DAY).toISOString().slice(0, 10);
    const title = uid("Drive");
    const bad = `${header}\nD1,${title},E2E Org,gig,remote,Remote,https://apply.example.test/x,https://careers.example.test/x,${by},"Test-only drive, isolated database."`;
    const p = await fac.post("/api/college/placement", { action: "preview", csv: bad });
    expect(p.status).toBe(200);
    expect(p.json.ok).toBe(false);
    expect((await fac.post("/api/college/placement", { action: "import", csv: bad })).status).toBe(400);
    const good = bad.replace(",gig,", ",job,");
    const imp = await fac.post("/api/college/placement", { action: "import", csv: good });
    expect(imp.status, JSON.stringify(imp.json)).toBe(201);
    const a = await pageAs("studentA");
    await a.goto("/opportunities");
    await expect(a.getByText(title)).toBeVisible();
    const c = await pageAs("studentC");
    await c.goto("/opportunities");
    await expect(c.getByText(title)).toHaveCount(0);
  });

  test("F27 interview: key points stay hidden until submit; self-score gives next steps @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    questionTitle = `E2E interview question ${uid()}?`;
    const c = await admin.post("/api/admin/items/interviewQuestions", {
      values: { title: questionTitle, round: "technical", skill: "hashing", keyPoints: "E2E-KEYPOINT-ONE\nE2E-KEYPOINT-TWO", followUp: "", modelAnswer: "E2E-MODEL-ANSWER", audience: "all", startsAt: new Date(Date.now() - 60_000).toISOString(), endsAt: null },
    });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    expect((await admin.post(`/api/admin/items/interviewQuestions/${c.json.id}`, { action: "publish", version: c.json.version })).status).toBe(200);
    const page = await pageAs("studentB");
    await page.goto("/interview");
    await expect(page.getByText(/AI feedback isn't set up yet/)).toBeVisible();
    await page.getByRole("button", { name: "Start practice round" }).click();
    await expect(page.getByText(questionTitle)).toBeVisible();
    expect(await page.content()).not.toContain("E2E-KEYPOINT-ONE");
    await page.getByLabel("Your answer").first().fill("A hash map stores key-value pairs with average O(1) lookups.");
    await page.getByRole("button", { name: "Submit answers" }).click();
    await expect(page.getByText("E2E-KEYPOINT-ONE")).toBeVisible();
    for (const group of await page.getByRole("radiogroup").all()) await group.getByRole("radio").nth(2).check();
    await page.getByRole("button", { name: "Save my scores" }).click();
    await expect(page.getByRole("heading", { name: "Next steps" })).toBeVisible();
  });

  test("F29 your data: export needs a recent sign-in; delete and deletion request are audited", async ({ api, pageAs }) => {
    const user = fixtures().users.studentB;
    const ctx = await pwRequest.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { origin: BASE_URL }, ignoreHTTPSErrors: true });
    expect((await ctx.post("/api/account/login", { data: { email: user.email, password: user.password } })).status()).toBe(200);
    const ex = await ctx.get("/api/account/data");
    expect(ex.status()).toBe(200);
    expect(ex.headers()["content-disposition"]).toMatch(/attachment/);
    const body = await ex.json();
    expect(body.account.email).toBe(user.email);
    // Auth secrets never appear (the student's own submitted interview session, with its key points, is theirs to export).
    expect(JSON.stringify(body)).not.toMatch(/"password"|"token"|hashedPassword/i);
    expect(body.data.interviewSessions.length).toBeGreaterThan(0);
    const bad = await ctx.post("/api/account/data", { data: { action: "delete_learning", confirm: "delete" } });
    expect(bad.status()).toBe(400);
    const del = await ctx.post("/api/account/data", { data: { action: "delete_learning", confirm: "DELETE" } });
    expect(del.status()).toBe(200);
    expect((await del.json()).deleted.interviewSessions).toBeGreaterThan(0);
    expect((await ctx.post("/api/account/data", { data: { action: "request_deletion" } })).status()).toBe(200);
    await ctx.dispose();
    const admin = await pageAs("admin");
    await admin.goto("/admin/privacy");
    await expect(admin.getByText(user.email)).toBeVisible();
    await (await api.as("studentB")).post("/api/account/data", { action: "cancel_deletion" });
  });

  test("F30 invites: a bad link explains itself and the token leaves the address bar", async ({ page }) => {
    await page.goto(`/setup/invite#${"x".repeat(43)}`);
    await expect(page.getByText(/invalid, expired or already used/)).toBeVisible();
    expect(page.url()).not.toContain("#");
  });

  test("F31 community, terms and privacy are their own public pages @smoke", async ({ page }) => {
    await page.goto("/community");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("learn, build and compete");
    await expect(page.getByText("E2E Test College A")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Colleges on .* \(2\)/ })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/community$/);
    // The centre nav is hidden below 900 px by design (links live in the page and footer there).
    if (!test.info().project.name.startsWith("mobile")) {
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Community" })).toHaveAttribute("aria-current", "page");
    }
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("real skills");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/about$/);
    for (const [path, title] of [["/terms", "Terms of Use"], ["/privacy", "Privacy Policy"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    }
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  });
});
