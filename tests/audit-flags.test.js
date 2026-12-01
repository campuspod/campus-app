// F21 audit-log viewer + feature flags. Throwaway in-memory replica set; test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { featureOffResponse, getFeatureFlags, setFeature } from "@/lib/server/features";
import { formatDetails, listAudit, parseCursor, auditActions } from "@/lib/server/audit";
import { featureToggleSchema } from "@/lib/server/schemas";
import { DEFAULT_FLAGS, FEATURE_KEYS, featureForApi, featureForPage } from "@/lib/shared/features";

let replSet;
let client;
let db;
const COLS = ["settings", "auditLog", "user"];

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("audit-flag-tests");
  for (const c of COLS) await db.createCollection(c);
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of COLS) await db.collection(c).deleteMany({});
});

describe("feature flag mapping", () => {
  it("maps student pages and APIs, never admin/organizer/judge paths", () => {
    expect(featureForPage("/learning")).toBe("learning");
    expect(featureForPage("/learning/build/abc")).toBe("learning");
    expect(featureForPage("/practice")).toBe("learning");
    expect(featureForPage("/opportunities/123")).toBe("opportunities");
    expect(featureForPage("/home")).toBeNull();
    expect(featureForPage("/teamsx")).toBeNull();
    expect(featureForApi("/api/teams")).toBe("teams");
    expect(featureForApi("/api/teams/abc")).toBe("teams");
    expect(featureForApi("/api/learning/drafts/x/pdf")).toBe("learning");
    for (const p of ["/api/organizer/hackathons/1", "/api/judge/evaluations", "/api/admin/items/opportunities", "/api/admin/features", "/api/posts", "/api/profile"]) {
      expect(featureForApi(p)).toBeNull();
    }
  });

  it("validates toggles strictly", () => {
    expect(featureToggleSchema.safeParse({ key: "teams", enabled: false, version: 0 }).success).toBe(true);
    expect(featureToggleSchema.safeParse({ key: "admin", enabled: false, version: 0 }).success).toBe(false);
    expect(featureToggleSchema.safeParse({ key: "teams", enabled: "no", version: 0 }).success).toBe(false);
    expect(featureToggleSchema.safeParse({ key: "teams", enabled: false, version: 0, extra: 1 }).success).toBe(false);
  });
});

describe("feature flags", () => {
  it("defaults to every section on", async () => {
    const state = await getFeatureFlags(db);
    expect(state.flags).toEqual(DEFAULT_FLAGS);
    expect(state.version).toBe(0);
    expect(Object.keys(state.flags).sort()).toEqual([...FEATURE_KEYS].sort());
    expect(await featureOffResponse(db, "/api/teams")).toBeNull();
  });

  it("turns a section off and on with versions and audit entries", async () => {
    const admin = String(new ObjectId());
    const off = await setFeature(client, db, { key: "teams", enabled: false, version: 0, actorId: admin });
    expect(off.flags.teams).toBe(false);
    expect(off.flags.events).toBe(true);
    expect(off.version).toBe(1);
    expect(off.changes.teams.by).toBe(admin);

    const res = await featureOffResponse(db, "/api/teams/abc");
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toMatchObject({ code: "feature_disabled", service: "feature", feature: "teams" });
    expect(await featureOffResponse(db, "/api/events/abc")).toBeNull();
    expect(await featureOffResponse(db, "/api/admin/features")).toBeNull();

    await expect(setFeature(client, db, { key: "teams", enabled: true, version: 0, actorId: admin })).rejects.toMatchObject({ status: 409, code: "stale" });
    const on = await setFeature(client, db, { key: "teams", enabled: true, version: 1, actorId: admin });
    expect(on.flags.teams).toBe(true);
    expect(on.version).toBe(2);

    const actions = (await db.collection("auditLog").find({}).sort({ at: 1 }).toArray()).map((e) => e.action);
    expect(actions).toEqual(["feature.disable", "feature.enable"]);
  });

  it("refuses a stale first write and unknown keys", async () => {
    await expect(setFeature(client, db, { key: "teams", enabled: false, version: 3, actorId: "a" })).rejects.toMatchObject({ status: 409 });
    await expect(setFeature(client, db, { key: "admin", enabled: false, version: 0, actorId: "a" })).rejects.toMatchObject({ status: 400 });
    expect(await db.collection("auditLog").countDocuments()).toBe(0);
  });
});

describe("audit log viewer", () => {
  it("pages newest first with a stable cursor, filters by action and names actors", async () => {
    const adminId = new ObjectId();
    await db.collection("user").insertOne({ _id: adminId, name: "Test Admin", email: "admin@test.example" });
    const base = new Date("2026-11-01T00:00:00Z").getTime();
    const docs = [];
    for (let i = 0; i < 7; i++) {
      // Two entries share each timestamp, so ordering must fall back to _id.
      const at = new Date(base + Math.floor(i / 2) * 60_000);
      docs.push({ at, actorId: i === 6 ? "cli" : String(adminId), action: i % 2 ? "post.remove" : "college.approve", target: { type: "x", id: new ObjectId() }, details: { n: i } });
    }
    await db.collection("auditLog").insertMany(docs);

    const seen = [];
    let before;
    for (let guard = 0; guard < 10; guard++) {
      const page = await listAudit(db, { before }, 3);
      seen.push(...page.rows);
      if (!page.next) break;
      before = page.next;
    }
    expect(seen.length).toBe(7);
    expect(new Set(seen.map((r) => r.id)).size).toBe(7);
    const times = seen.map((r) => r.at);
    expect([...times].sort().reverse()).toEqual(times);
    expect(seen.find((r) => r.details[0]?.value === "6").actor.name).toBe("System / CLI");
    expect(seen.find((r) => r.details[0]?.value === "0").actor).toEqual({ name: "Test Admin", email: "admin@test.example" });

    const filtered = await listAudit(db, { action: "post.remove" }, 50);
    expect(filtered.rows.length).toBe(3);
    expect(filtered.rows.every((r) => r.action === "post.remove")).toBe(true);
    expect(await auditActions(db)).toEqual(["college.approve", "post.remove"]);
  });

  it("parses cursors strictly and shortens details", () => {
    expect(parseCursor("2026-11-01T00:00:00.000Z_" + "a".repeat(24))).not.toBeNull();
    for (const bad of ["", "x", "2026-11-01_abc", { $gt: "" }, "2026-11-01T00:00:00.000Z_" + "z".repeat(24)]) expect(parseCursor(bad)).toBeNull();
    const out = formatDetails({ a: "x".repeat(500), b: { nested: true }, c: 1, d: 2, e: 3, f: 4, g: 5, h: 6, i: 7 });
    expect(out.length).toBe(8);
    expect(out[0].value.length).toBe(120);
    expect(out[1].value).toBe('{"nested":true}');
    expect(formatDetails(null)).toEqual([]);
  });
});
