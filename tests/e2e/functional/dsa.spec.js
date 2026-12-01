// Company DSA E2E (F22): admin publishes, students see it, hidden tests never leave the server,
// drafts save, and Run/Submit report the judge as unavailable instead of faking a verdict.
import { test, expect } from "../fixtures.js";
import { uid } from "../helpers/env.js";

function problem(over = {}) {
  return {
    title: uid("Sum E2E"),
    topic: "Arrays",
    difficulty: "easy",
    tags: [],
    companies: ["E2E Test Company"],
    statement: "Return the sum of two integers read from input. Test-only problem.",
    constraints: "",
    examples: [{ input: "1 2", output: "3", explanation: "" }],
    languages: ["java", "python"],
    timeLimitMs: 2000,
    sampleTests: [{ input: "1 2", output: "3" }],
    hiddenTests: [{ input: "E2E-HIDDEN-INPUT-777", output: "E2E-HIDDEN-OUTPUT-777" }],
    ...over,
  };
}

test.describe.serial("company DSA", () => {
  const values = problem();
  let id;

  test("students can't create problems", async ({ api }) => {
    expect((await (await api.as("studentA")).post("/api/admin/dsa", { values: problem() })).status).toBe(403);
  });

  test("admin publishes; students see it in the list @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const c = await admin.post("/api/admin/dsa", { values });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    id = c.json.id;
    expect((await admin.post(`/api/admin/dsa/${id}`, { action: "publish" })).status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/dsa");
    await expect(page.getByText(values.title).first()).toBeVisible();
  });

  test("hidden tests never reach the browser", async ({ pageAs }) => {
    const page = await pageAs("studentA");
    await page.goto(`/dsa/${id}`);
    await expect(page.getByText(values.statement).first()).toBeVisible();
    const html = await page.content();
    expect(html).not.toContain("E2E-HIDDEN-INPUT-777");
    expect(html).not.toContain("E2E-HIDDEN-OUTPUT-777");
  });

  test("drafts save per language", async ({ api }) => {
    const r = await (await api.as("studentA")).post(`/api/dsa/${id}`, { action: "draft", language: "java", code: "class Main {}" });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
  });

  test("Run and Submit report the judge as unavailable (no simulated verdict)", async ({ api }) => {
    const a = await api.as("studentA");
    for (const action of ["run", "submit"]) {
      const r = await a.post(`/api/dsa/${id}`, { action, language: "java", code: "class Main {}" });
      expect(r.status, `${action}: ${JSON.stringify(r.json)}`).toBe(503);
      expect(r.json.error.service, action).toBe("judge");
      expect(JSON.stringify(r.json)).not.toMatch(/accepted/i);
    }
  });

  test("unsupported languages and oversized code are rejected", async ({ api }) => {
    const a = await api.as("studentA");
    expect((await a.post(`/api/dsa/${id}`, { action: "draft", language: "cobol", code: "" })).status).toBe(400);
    expect((await a.post(`/api/dsa/${id}`, { action: "draft", language: "java", code: "x".repeat(70_000) })).status).toBe(400);
  });
});
