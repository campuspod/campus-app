// Security ordering checks (SECURITY_NOTES #1, #9). Better Auth is replaced by a stub
// session source; no database is touched.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const state = { session: null };
vi.mock("@/lib/server/auth", () => ({
  getAuth: () => ({ api: { getSession: async () => state.session } }),
  hasRole: (user, ...roles) => Array.isArray(user?.roles) && roles.some((r) => user.roles.includes(r)),
  requireUser: async () => state.session?.user,
}));

const { adminPost } = await import("@/lib/server/admin");
const { memberPost } = await import("@/lib/server/member");
const authRoute = await import("@/app/api/auth/[...all]/route.js");

const schema = z.strictObject({ name: z.string().min(3, "Name is too short.") });
const handler = vi.fn(async () => new Response("{}", { status: 200 }));

function req(body, origin = "http://app.test") {
  return new Request("http://app.test/api/x", {
    method: "POST",
    headers: { host: "app.test", origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function errorOf(res) {
  return { status: res.status, ...(await res.json()).error };
}

beforeEach(() => {
  state.session = null;
  handler.mockClear();
});

describe("adminPost checks the role before the body", () => {
  it("signed out + invalid body → 401 without field details", async () => {
    const e = await errorOf(await adminPost(req({ bogus: 1 }), schema, handler));
    expect(e.status).toBe(401);
    expect(e.fields).toBeUndefined();
  });

  it("student + invalid body → 403 without field details", async () => {
    state.session = { user: { id: "u1", roles: ["student"] } };
    const e = await errorOf(await adminPost(req({ bogus: 1 }), schema, handler));
    expect(e).toMatchObject({ status: 403, code: "forbidden" });
    expect(e.fields).toBeUndefined();
    expect(handler).not.toHaveBeenCalled();
  });

  it("admin + invalid body → 400 with field details", async () => {
    state.session = { user: { id: "a1", roles: ["admin"] } };
    const e = await errorOf(await adminPost(req({ name: "x" }), schema, handler));
    expect(e.status).toBe(400);
    expect(e.fields).toBeDefined();
  });

  it("cross-site requests are refused before anything else", async () => {
    state.session = { user: { id: "a1", roles: ["admin"] } };
    expect((await adminPost(req({ name: "valid" }, "https://evil.test"), schema, handler)).status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("memberPost checks the session before the body", () => {
  it("signed out + invalid body → 401 without field details", async () => {
    const e = await errorOf(await memberPost(req({ bogus: 1 }), schema, handler));
    expect(e.status).toBe(401);
    expect(e.fields).toBeUndefined();
  });

  it("signed in + invalid body → 400", async () => {
    state.session = { user: { id: "u1", roles: ["student"] } };
    expect((await memberPost(req({ name: "x" }), schema, handler)).status).toBe(400);
  });
});

describe("Better Auth catch-all allowlist", () => {
  it("exposes only get-session and sign-out", () => {
    expect([...authRoute.ALLOWED_AUTH_PATHS].sort()).toEqual(["/api/auth/get-session", "/api/auth/sign-out"]);
  });

  it("answers 404 for update-user, sign-up and other endpoints, even before readiness", async () => {
    for (const path of ["/api/auth/update-user", "/api/auth/sign-up/email", "/api/auth/change-email", "/api/auth/delete-user", "/api/auth/sign-in/email"]) {
      const res = await authRoute.POST(new Request(`http://app.test${path}`, { method: "POST", body: JSON.stringify({ image: "https://x.test/a.png" }) }));
      expect(res.status, path).toBe(404);
    }
  });
});
