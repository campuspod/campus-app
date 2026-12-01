// Daily quiz E2E (F22): admin publishes, student attempts, server scores, review locks, rankings update.
import { test, expect } from "../fixtures.js";
import { uid } from "../helpers/env.js";

const DAY = 86_400_000;
function quiz(over = {}) {
  return {
    title: uid("Quiz"),
    topic: "Data Structures",
    kind: "daily",
    tags: [],
    durationMin: 10,
    opensAt: new Date(Date.now() - 60_000).toISOString(),
    closesAt: new Date(Date.now() + DAY).toISOString(),
    questions: [
      { id: "q1", prompt: "Which structure is LIFO?", options: [{ id: "a", text: "Stack" }, { id: "b", text: "Queue" }], correctOptionId: "a", explanation: "E2E-EXPLANATION-SECRET" },
      { id: "q2", prompt: "Which structure is FIFO?", options: [{ id: "a", text: "Stack" }, { id: "b", text: "Queue" }], correctOptionId: "b", explanation: "" },
    ],
    ...over,
  };
}

test.describe.serial("daily quiz", () => {
  const values = quiz();
  let id;

  test("students can't create or publish quizzes", async ({ api }) => {
    expect((await (await api.as("studentA")).post("/api/admin/quizzes", { values: quiz() })).status).toBe(403);
  });

  test("a question's correct option must be one of its options", async ({ api }) => {
    const bad = quiz();
    bad.questions[0].correctOptionId = "zz";
    expect((await (await api.as("admin")).post("/api/admin/quizzes", { values: bad })).status).toBe(400);
  });

  test("admin creates and publishes; it shows on the quiz hub @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const c = await admin.post("/api/admin/quizzes", { values });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    id = c.json.id;
    expect((await admin.post(`/api/admin/quizzes/${id}`, { action: "publish" })).status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/quizzes");
    // The hub card shows the topic and a Start link (S14 design), not the internal title.
    const card = page.getByRole("region", { name: "Daily Quiz" });
    await expect(card).toContainText(values.topic);
    await expect(card.getByRole("link", { name: /Start Quiz/ })).toHaveAttribute("href", `/quizzes/${id}`);
  });

  test("answers and explanations aren't sent before submitting", async ({ api, pageAs }) => {
    const page = await pageAs("studentB");
    await page.goto(`/quizzes/${id}`);
    const html = await page.content();
    expect(html).not.toContain("E2E-EXPLANATION-SECRET");
    expect(html).not.toContain("correctOptionId");
    const review = await (await api.as("studentB")).ctx.fetch(`/quizzes/${id}/review`);
    expect(await review.text()).not.toContain("E2E-EXPLANATION-SECRET");
  });

  test("the server scores the attempt: one correct answer = 1/2", async ({ api }) => {
    const a = await api.as("studentA");
    const s = await a.post(`/api/quizzes/${id}`, { action: "start" });
    expect(s.status, JSON.stringify(s.json)).toBe(200);
    expect(s.json.status).toBe("in_progress");
    expect((await a.post(`/api/quizzes/${id}`, { action: "answer", questionId: "q1", optionId: "a" })).status).toBe(200);
    // Tampering: answers for a question that isn't in the quiz are refused outright.
    const forged = await a.post(`/api/quizzes/${id}`, { action: "submit", answers: { q1: "a", q2: "a", ghost: "a" } });
    expect(forged.status).toBe(400);
    const done = await a.post(`/api/quizzes/${id}`, { action: "submit", answers: { q1: "a", q2: "a" } });
    expect(done.status, JSON.stringify(done.json)).toBe(200);
    expect(done.json.score).toBe(1);
    expect(done.json.total).toBe(2);
  });

  test("a second submit can't change the score", async ({ api }) => {
    const a = await api.as("studentA");
    const again = await a.post(`/api/quizzes/${id}`, { action: "submit", answers: { q1: "a", q2: "b" } });
    if (again.status === 200) expect(again.json.score).toBe(1);
    else expect(again.status).toBeGreaterThanOrEqual(400);
    const restart = await a.post(`/api/quizzes/${id}`, { action: "start" });
    if (restart.status === 200) expect(restart.json.status).toBe("submitted");
    else expect(restart.status).toBeGreaterThanOrEqual(400);
  });

  test("after submitting, the review shows the explanation", async ({ pageAs }) => {
    const page = await pageAs("studentA");
    await page.goto(`/quizzes/${id}/review`);
    await expect(page.getByText("E2E-EXPLANATION-SECRET")).toBeVisible();
  });

  test("rankings reflect the server score (10 points per correct answer)", async ({ pageAs }) => {
    const page = await pageAs("studentA");
    await page.goto("/rankings");
    await expect(page.locator("main")).toContainText("E2E Student A");
    await expect(page.locator("main")).toContainText("10");
  });

  test("a closed quiz can't be started", async ({ api }) => {
    const admin = await api.as("admin");
    const past = quiz({ opensAt: new Date(Date.now() - 3 * DAY).toISOString(), closesAt: new Date(Date.now() - 2 * DAY).toISOString() });
    const c = await admin.post("/api/admin/quizzes", { values: past });
    expect(c.status).toBe(201);
    await admin.post(`/api/admin/quizzes/${c.json.id}`, { action: "publish" });
    const r = await (await api.as("studentB")).post(`/api/quizzes/${c.json.id}`, { action: "start" });
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
  });
});
