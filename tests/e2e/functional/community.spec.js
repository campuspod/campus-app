// Community feed E2E (F22): create through the UI, interact, report, moderate, visibility by college.
import { test, expect } from "../fixtures.js";
import { completeProfile } from "../helpers/data.js";
import { uid } from "../helpers/env.js";

test.describe.serial("community feed", () => {
  const text = `${uid("Post")} hello campus`;
  let postId;

  test("a student posts from the composer and sees it in the feed @smoke", async ({ pageAs, api }) => {
    await completeProfile(await api.as("studentA"), { name: "E2E Student A" });
    const page = await pageAs("studentA");
    await page.goto("/home");
    const box = page.getByLabel("Post text");
    await box.click();
    await box.fill(text);
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/posts") && r.request().method() === "POST");
    await page.getByRole("button", { name: "Post", exact: true }).click();
    const res = await posted;
    expect(res.status()).toBe(201);
    postId = (await res.json()).id;
    await expect(page.getByText(text)).toBeVisible();
  });

  test("a classmate can like and comment; counts come from the database", async ({ api, pageAs }) => {
    const b = await api.as("studentB");
    expect((await b.post(`/api/posts/${postId}`, { action: "like" })).status).toBe(200);
    expect((await b.post(`/api/posts/${postId}`, { action: "like" })).status).toBe(200); // idempotent
    const c = await b.post(`/api/posts/${postId}`, { action: "comment", text: "Nice one" });
    expect(c.status).toBe(201);
    const page = await pageAs("studentA");
    await page.goto(`/posts/${postId}`);
    await expect(page.getByText("Nice one")).toBeVisible();
    await expect(page.getByRole("article").first()).toContainText("1");
  });

  test("a student at another college can't see or touch the post", async ({ api, pageAs }) => {
    const c = await api.as("studentC");
    expect((await c.post(`/api/posts/${postId}`, { action: "like" })).status).toBe(404);
    expect((await c.post(`/api/posts/${postId}`, { action: "comment", text: "hi" })).status).toBe(404);
    const page = await pageAs("studentC");
    const r = await page.goto(`/posts/${postId}`);
    expect(r.status()).toBe(404);
  });

  test("only the author can delete; others get 403", async ({ api }) => {
    const b = await api.as("studentB");
    expect((await b.post(`/api/posts/${postId}`, { action: "delete" })).status).toBe(403);
  });

  test("duplicate reports are refused; admin removal hides the post and is audited", async ({ api, pageAs }) => {
    const b = await api.as("studentB");
    expect((await b.post(`/api/posts/${postId}`, { action: "report", reason: "spam", note: "" })).status).toBe(201);
    expect((await b.post(`/api/posts/${postId}`, { action: "report", reason: "spam", note: "" })).status).toBe(409);
    const a = await api.as("studentA");
    expect((await a.post(`/api/posts/${postId}`, { action: "report", reason: "spam", note: "" })).status).toBe(400);

    const admin = await api.as("admin");
    const m = await admin.post(`/api/admin/reports/${postId}`, { action: "remove" });
    expect(m.status).toBe(200);
    const page = await pageAs("studentB");
    await page.goto("/home");
    await expect(page.getByText(text)).toHaveCount(0);
    const audit = await pageAs("admin");
    await audit.goto("/admin/audit?action=post.remove");
    await expect(audit.getByRole("list", { name: "Audit entries" }).getByText("post.remove", { exact: true }).first()).toBeVisible();
  });

  test("post text is rendered as text, never as HTML", async ({ api, pageAs }) => {
    const a = await api.as("studentA");
    const payload = `<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>${uid("xss")}`;
    const r = await a.post("/api/posts", { kind: "text", text: payload });
    expect(r.status).toBe(201);
    const page = await pageAs("studentB");
    await page.goto(`/posts/${r.json.id}`);
    await expect(page.getByText(payload)).toBeVisible();
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  });

  test("photo posts are refused while image storage is off (no fake upload)", async ({ api }) => {
    const a = await api.as("studentA");
    const r = await a.ctx.post("/api/posts/photo", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0]) } }, failOnStatusCode: false });
    expect(r.status()).toBe(503);
    expect((await r.json()).error.service).toBe("images");
  });
});
