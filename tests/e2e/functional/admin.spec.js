// Admin E2E (F22): opportunities (F20), feature flags (F21) incl. bypass attempts, audit log, roles.
import { test, expect } from "../fixtures.js";
import { opportunityValues } from "../helpers/data.js";

test.describe.serial("opportunities: admin → student", () => {
  const values = opportunityValues();
  let id;

  test("admin creates and publishes; students see it with the official source @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const c = await admin.post("/api/admin/items/opportunities", { values });
    expect(c.status, JSON.stringify(c.json)).toBe(201);
    id = c.json.id;
    const p = await admin.post(`/api/admin/items/opportunities/${id}`, { action: "publish", version: c.json.version });
    expect(p.status).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/opportunities");
    await expect(page.getByText(values.title)).toBeVisible();
    await page.goto(`/opportunities/${id}`);
    const apply = page.getByRole("link", { name: /Apply on apply\.example\.test/ });
    await expect(apply).toHaveAttribute("href", values.applyLink);
    await expect(apply).toHaveAttribute("rel", /noopener/);
    await expect(page.getByRole("link", { name: /Official source/ })).toHaveAttribute("href", values.sourceLink);
  });

  test("students can't create postings", async ({ api }) => {
    const r = await (await api.as("studentA")).post("/api/admin/items/opportunities", { values: opportunityValues() });
    expect(r.status).toBe(403);
    expect(r.json.error.fields).toBeUndefined();
  });

  test("non-https links are refused", async ({ api }) => {
    const r = await (await api.as("admin")).post("/api/admin/items/opportunities", { values: opportunityValues({ applyLink: "http://insecure.example.test" }) });
    expect(r.status).toBe(400);
  });
});

test.describe.serial("feature flags", () => {
  test("turning Opportunities off hides nav, gates pages and APIs; on restores @smoke", async ({ api, pageAs }) => {
    const admin = await api.as("admin");
    const off = await admin.post("/api/admin/features", { key: "opportunities", enabled: false, version: 0 });
    expect(off.status, JSON.stringify(off.json)).toBe(200);
    const page = await pageAs("studentA");
    await page.goto("/opportunities");
    await expect(page.getByText("This section is turned off right now")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Opportunities" })).toHaveCount(0);
    const on = await admin.post("/api/admin/features", { key: "opportunities", enabled: true, version: off.json.version });
    expect(on.status).toBe(200);
    await page.goto("/opportunities");
    await expect(page.getByText("This section is turned off right now")).toHaveCount(0);
  });

  test("direct API bypass of a disabled section is refused", async ({ api }) => {
    const admin = await api.as("admin");
    const state = await admin.post("/api/admin/features", { key: "teams", enabled: false, version: 999 });
    expect(state.status).toBe(409); // stale version is refused
    const cur = await admin.ctx.fetch("/admin/features");
    expect(cur.status()).toBe(200);
    // Read the current version from a no-op flip pair.
    let version = 2;
    for (let v = 0; v < 20; v++) {
      const t = await admin.post("/api/admin/features", { key: "teams", enabled: false, version: v });
      if (t.status === 200) {
        version = t.json.version;
        break;
      }
    }
    const b = await api.as("studentB");
    const blocked = await b.post("/api/teams/000000000000000000000000", { action: "leave" });
    expect(blocked.status).toBe(503);
    expect(blocked.json.error.code).toBe("feature_disabled");
    expect((await admin.post("/api/admin/features", { key: "teams", enabled: true, version })).status).toBe(200);
  });

  test("students can't change flags", async ({ api }) => {
    const r = await (await api.as("studentA")).post("/api/admin/features", { key: "teams", enabled: false, version: 0 });
    expect(r.status).toBe(403);
  });
});

test.describe("audit log and roles", () => {
  test("flag changes and publishes are in the audit log", async ({ pageAs }) => {
    const page = await pageAs("admin");
    await page.goto("/admin/audit");
    const entries = page.getByRole("list", { name: "Audit entries" });
    await expect(entries.getByText("feature.disable", { exact: true }).first()).toBeVisible();
    await expect(entries.getByText("opportunity.publish", { exact: true }).first()).toBeVisible();
  });

  test("admin can only grant organizer/faculty; never admin", async ({ api, fx }) => {
    const admin = await api.as("admin");
    const bad = await admin.post("/api/admin/roles", { action: "grant", email: fx.users.studentC.email, role: "admin" });
    expect(bad.status).toBe(400);
    const ok = await admin.post("/api/admin/roles", { action: "grant", email: fx.users.studentC.email, role: "organizer" });
    expect(ok.status).toBe(200);
    const undo = await admin.post("/api/admin/roles", { action: "revoke", email: fx.users.studentC.email, role: "organizer" });
    expect(undo.status).toBe(200);
  });
});
