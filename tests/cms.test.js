// Runs against a throwaway in-memory replica set. Test-only data.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { discardDraft, publishSection, readSection, saveDraft } from "@/lib/server/cms";
import { activeItemsFor, createItem, transitionItem, updateDraft } from "@/lib/server/content-items";
import { contentActionSchema, itemCreateSchema } from "@/lib/server/schemas";
import { defaultsFor } from "@/lib/shared/cms-fields";
import { rules } from "@/lib/shared/validators";

let replSet;
let client;
let db;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  client = await MongoClient.connect(replSet.getUri());
  db = client.db("cms-tests");
  for (const c of ["settings", "auditLog", "announcements", "placements", "colleges"]) await db.createCollection(c);
});

afterAll(async () => {
  await client?.close();
  await replSet?.stop();
});

beforeEach(async () => {
  for (const c of ["settings", "auditLog", "announcements", "placements", "colleges"]) await db.collection(c).deleteMany({});
});

const actorId = "admin-1";
const brand = (wordmark) => ({ ...defaultsFor("brand"), wordmark });

async function failure(promise) {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("expected an error");
}

describe("site content", () => {
  it("starts on defaults, saves a draft without touching published, then publishes it", async () => {
    let s = await readSection(db, "brand");
    expect(s).toMatchObject({ version: 0, hasDraft: false, isPublished: false });
    expect(s.published.wordmark).toBe(defaultsFor("brand").wordmark);

    s = await saveDraft(db, { key: "brand", version: 0, values: brand("Draft Name"), actorId });
    expect(s).toMatchObject({ version: 1, hasDraft: true, isPublished: false });
    expect(s.draft.wordmark).toBe("Draft Name");
    expect(s.published.wordmark).toBe(defaultsFor("brand").wordmark);

    s = await publishSection(client, db, { key: "brand", version: 1, values: s.draft, actorId });
    expect(s).toMatchObject({ version: 2, hasDraft: false, isPublished: true });
    expect(s.published.wordmark).toBe("Draft Name");
    expect(await db.collection("auditLog").countDocuments({ action: "content.publish" })).toBe(1);
  });

  it("rejects a stale version instead of overwriting another admin's edit", async () => {
    await saveDraft(db, { key: "brand", version: 0, values: brand("First"), actorId });
    const err = await failure(saveDraft(db, { key: "brand", version: 0, values: brand("Second"), actorId }));
    expect(err.status).toBe(409);
    const err2 = await failure(publishSection(client, db, { key: "brand", version: 7, values: brand("X"), actorId }));
    expect(err2.status).toBe(409);
    expect((await readSection(db, "brand")).draft.wordmark).toBe("First");
    expect(await db.collection("auditLog").countDocuments()).toBe(0);
  });

  it("discards a draft back to the published values", async () => {
    let s = await publishSection(client, db, { key: "brand", version: 0, values: brand("Live"), actorId });
    s = await saveDraft(db, { key: "brand", version: s.version, values: brand("Unfinished"), actorId });
    s = await discardDraft(db, { key: "brand", version: s.version, actorId });
    expect(s.hasDraft).toBe(false);
    expect(s.draft.wordmark).toBe("Live");
  });

  it("validates content fields and drops unknown ones", () => {
    const schema = contentActionSchema("brand");
    expect(schema.safeParse({ action: "save", version: 0, values: brand("") }).success).toBe(false);
    expect(schema.safeParse({ action: "save", version: 0, values: { ...brand("Ok name"), extra: "x" } }).success).toBe(false);
    expect(schema.safeParse({ action: "save", version: 0, values: brand("  Ok   name ") }).data.values.wordmark).toBe("Ok name");
  });
});

const now = Date.now();
const iso = (offsetMin) => new Date(now + offsetMin * 60_000).toISOString();

function announcement(extra = {}) {
  return itemCreateSchema("announcements").parse({
    values: { title: "Test notice", body: "Test body", audience: "all", startsAt: iso(-60), ...extra },
  }).values;
}

describe("announcements and placements", () => {
  it("runs draft → edit → publish → edit refused → unpublish → archive, auditing transitions", async () => {
    let item = await createItem(db, "announcements", { values: announcement(), actorId });
    expect(item).toMatchObject({ status: "draft", version: 1 });
    item = await updateDraft(db, "announcements", { id: item.id, version: 1, values: announcement({ title: "Edited notice" }), actorId });
    expect(item).toMatchObject({ title: "Edited notice", version: 2 });

    item = await transitionItem(client, db, "announcements", { id: item.id, version: 2, action: "publish", actorId });
    expect(item.status).toBe("published");
    const refused = await failure(updateDraft(db, "announcements", { id: item.id, version: item.version, values: announcement(), actorId }));
    expect(refused).toMatchObject({ status: 409, code: "wrong_status" });

    item = await transitionItem(client, db, "announcements", { id: item.id, version: item.version, action: "unpublish", actorId });
    item = await transitionItem(client, db, "announcements", { id: item.id, version: item.version, action: "archive", actorId });
    expect(item.status).toBe("archived");
    const again = await failure(transitionItem(client, db, "announcements", { id: item.id, version: item.version, action: "publish", actorId }));
    expect(again.status).toBe(409);
    expect(await db.collection("auditLog").countDocuments()).toBe(3);
  });

  it("refuses stale versions and items whose end date has passed", async () => {
    const item = await createItem(db, "announcements", { values: announcement(), actorId });
    expect((await failure(transitionItem(client, db, "announcements", { id: item.id, version: 99, action: "publish", actorId }))).code).toBe("stale");
    const ended = await createItem(db, "announcements", { values: announcement({ startsAt: iso(-120), endsAt: iso(-60) }), actorId });
    expect((await failure(transitionItem(client, db, "announcements", { id: ended.id, version: 1, action: "publish", actorId }))).status).toBe(422);
  });

  it("only allows approved colleges as an audience", async () => {
    const missing = String(new ObjectId());
    expect((await failure(createItem(db, "announcements", { values: announcement({ audience: missing }), actorId }))).status).toBe(400);
  });

  it("shows students only live items for everyone or their own college", async () => {
    const mine = (await db.collection("colleges").insertOne({ name: "Mine", status: "approved", domains: ["mine.invalid"] })).insertedId;
    const other = (await db.collection("colleges").insertOne({ name: "Other", status: "approved", domains: ["other.invalid"] })).insertedId;
    const make = async (title, extra, publish = true) => {
      const it = await createItem(db, "announcements", { values: announcement({ title, ...extra }), actorId });
      if (publish) await transitionItem(client, db, "announcements", { id: it.id, version: 1, action: "publish", actorId });
    };
    await make("For all", {});
    await make("For mine", { audience: String(mine) });
    await make("For other", { audience: String(other) });
    await make("Future", { startsAt: iso(60) });
    await make("Still a draft", {}, false);
    await make("Ending soon", { endsAt: iso(1) });

    const seen = await activeItemsFor(db, "announcements", { collegeId: String(mine) }, new Date(now));
    expect(seen.map((a) => a.title).sort()).toEqual(["Ending soon", "For all", "For mine"]);
    const later = await activeItemsFor(db, "announcements", { collegeId: String(mine) }, new Date(now + 5 * 60_000));
    expect(later.map((a) => a.title)).not.toContain("Ending soon");
  });

  it("requires an end date and a link for placements, and hides the sponsor from students", async () => {
    const schema = itemCreateSchema("placements");
    const base = { sponsor: "Test Sponsor", kind: "Event", title: "Test card", link: "/explore", theme: "peach", art: "arcs", audience: "all", startsAt: iso(-10) };
    expect(schema.safeParse({ values: base }).success).toBe(false);
    expect(schema.safeParse({ values: { ...base, endsAt: iso(60), link: "" } }).success).toBe(false);
    const values = schema.parse({ values: { ...base, endsAt: iso(60) } }).values;
    const item = await createItem(db, "placements", { values, actorId });
    await transitionItem(client, db, "placements", { id: item.id, version: 1, action: "publish", actorId });
    const [shown] = await activeItemsFor(db, "placements", { collegeId: null }, new Date(now));
    expect(shown.title).toBe("Test card");
    expect(shown.sponsor).toBeUndefined();
  });
});

describe("link rule", () => {
  it("accepts site paths and https links only", () => {
    expect(rules.link("")).toBeNull();
    expect(rules.link("/explore")).toBeNull();
    expect(rules.link("https://example.org/x")).toBeNull();
    expect(rules.link("//evil.example")).toBeTruthy();
    expect(rules.link("http://example.org")).toBeTruthy();
    expect(rules.link("javascript:alert(1)")).toBeTruthy();
    expect(rules.link("https://user:pw@example.org")).toBeTruthy();
  });
});
