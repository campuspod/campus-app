// F18 image uploads. Cloudinary is never contacted: `fetch` is stubbed per test and the
// database is a throwaway in-memory replica set. Test-only data.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { cloudinaryConfig, deliveryUrl, destroyImage, signParams, uploadImage, AVATAR_TRANSFORM, POST_TRANSFORM } from "@/lib/server/cloudinary";
import { checkImageBytes, readImageUpload, sniffImage, IMAGE_MAX_BYTES } from "@/lib/server/images";
import { photoFileError } from "@/lib/shared/images";
import { createPost, feed, getPost } from "@/lib/server/posts";
import { postCreateSchema, postPhotoSchema } from "@/lib/server/schemas";

const TEST_CFG = { apiKey: "test-key", apiSecret: "test-secret", cloudName: "test-cloud" };

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x24, 0, 0, 0]), Buffer.from("WEBPVP8 ")]);
const GIF = Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00", "latin1");
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const PDF = Buffer.from("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n", "latin1");

describe("cloudinary config + signing", () => {
  it("matches Cloudinary's documented signature example", () => {
    const params = { eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 };
    expect(signParams(params, "abcd")).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("ignores empty params when signing", () => {
    expect(signParams({ a: "1", b: undefined, c: "" }, "s")).toBe(signParams({ a: "1" }, "s"));
  });

  it("parses a valid CLOUDINARY_URL and rejects bad ones", () => {
    expect(cloudinaryConfig("cloudinary://k:s@my-cloud")).toEqual({ apiKey: "k", apiSecret: "s", cloudName: "my-cloud" });
    for (const bad of [undefined, "", "https://k:s@x", "cloudinary://k@x", "cloudinary://:s@x", "not a url", "cloudinary://k:s@bad.cloud"]) {
      expect(cloudinaryConfig(bad)).toBeNull();
    }
  });

  it("builds re-encoded delivery URLs only", () => {
    const asset = { cloud: "test-cloud", publicId: "campuspod/avatars/abc", version: 17 };
    expect(deliveryUrl(asset, AVATAR_TRANSFORM)).toBe("https://res.cloudinary.com/test-cloud/image/upload/f_auto,q_auto,c_fill,g_face,w_320,h_320/v17/campuspod/avatars/abc");
    expect(deliveryUrl(asset, POST_TRANSFORM)).toContain("/f_auto,q_auto,c_limit,w_1200/v17/");
  });
});

describe("image checks", () => {
  it("accepts JPEG, PNG and WebP by their bytes", () => {
    expect(sniffImage(JPEG)).toBe("image/jpeg");
    expect(sniffImage(PNG)).toBe("image/png");
    expect(sniffImage(WEBP)).toBe("image/webp");
  });

  it("refuses GIF, SVG, PDF, empty and oversized files", () => {
    for (const bytes of [GIF, SVG, PDF]) expect(() => checkImageBytes(bytes)).toThrow(expect.objectContaining({ status: 415 }));
    expect(() => checkImageBytes(Buffer.alloc(0))).toThrow(expect.objectContaining({ status: 400 }));
    const big = Buffer.concat([JPEG, Buffer.alloc(IMAGE_MAX_BYTES)]);
    expect(() => checkImageBytes(big)).toThrow(expect.objectContaining({ status: 413 }));
  });

  it("reads one image from a multipart request and refuses other bodies", async () => {
    const form = new FormData();
    form.append("file", new Blob([PNG], { type: "image/png" }), "a.png");
    form.append("text", "caption");
    const ok = await readImageUpload(new Request("http://x.test/api", { method: "POST", body: form }));
    expect(ok.mime).toBe("image/png");
    expect(ok.form.get("text")).toBe("caption");

    const renamed = new FormData();
    renamed.append("file", new Blob([SVG], { type: "image/png" }), "evil.png");
    await expect(readImageUpload(new Request("http://x.test/api", { method: "POST", body: renamed }))).rejects.toMatchObject({ status: 415 });

    const json = new Request("http://x.test/api", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    await expect(readImageUpload(json)).rejects.toMatchObject({ status: 400 });

    const tooBig = new Request("http://x.test/api", { method: "POST", headers: { "content-type": "multipart/form-data; boundary=x", "content-length": String(IMAGE_MAX_BYTES * 2) }, body: "x" });
    await expect(readImageUpload(tooBig)).rejects.toMatchObject({ status: 413 });
  });

  it("pre-checks files in the browser with the same limits", () => {
    expect(photoFileError({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(photoFileError({ type: "image/gif", size: 1000 })).toMatch(/JPEG/);
    expect(photoFileError({ type: "image/png", size: IMAGE_MAX_BYTES + 1 })).toMatch(/5 MB/);
  });
});

describe("uploadImage (stubbed fetch)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends a signed form without the secret and returns the stored asset", async () => {
    let sent;
    vi.stubGlobal("fetch", async (url, init) => {
      sent = { url, form: init.body };
      return new Response(JSON.stringify({ public_id: "campuspod/posts/u/abc", version: 42, width: 800, height: 600, secure_url: "https://ignored" }), { status: 200 });
    });
    const asset = await uploadImage(JPEG, { publicId: "campuspod/posts/u/abc", mime: "image/jpeg" }, TEST_CFG);
    expect(asset).toEqual({ cloud: "test-cloud", publicId: "campuspod/posts/u/abc", version: 42, width: 800, height: 600 });
    expect(sent.url).toBe("https://api.cloudinary.com/v1_1/test-cloud/image/upload");
    const fields = Object.fromEntries([...sent.form.entries()].filter(([k]) => k !== "file"));
    expect(fields.api_key).toBe("test-key");
    expect(Object.values(fields)).not.toContain("test-secret");
    const { signature, api_key: _k, ...signed } = fields;
    expect(signature).toBe(signParams(signed, "test-secret"));
    expect(fields.transformation).toBe("c_limit,h_1600,w_1600");
    expect(fields.overwrite).toBe("false");
  });

  it("maps provider failures to explicit errors and never fakes success", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: { message: "Invalid image file" } }), { status: 400 }));
    await expect(uploadImage(JPEG, { publicId: "p" }, TEST_CFG)).rejects.toMatchObject({ status: 400, code: "invalid_upload" });
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
    await expect(uploadImage(JPEG, { publicId: "p" }, TEST_CFG)).rejects.toMatchObject({ status: 502, code: "upload_failed" });
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("network");
    });
    await expect(uploadImage(JPEG, { publicId: "p" }, TEST_CFG)).rejects.toMatchObject({ status: 502 });
    await expect(uploadImage(JPEG, { publicId: "p" }, null)).rejects.toMatchObject({ status: 503 });
  });

  it("destroy is best-effort", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 500 }));
    expect(await destroyImage("campuspod/avatars/u", TEST_CFG)).toBe(false);
    expect(await destroyImage("campuspod/avatars/u", null)).toBe(false);
  });
});

describe("photo posts", () => {
  let replSet;
  let client;
  let db;
  const COLS = ["user", "profiles", "connections", "posts", "postLikes", "postComments", "pollVotes"];

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
    client = await MongoClient.connect(replSet.getUri());
    db = client.db("upload-tests");
    for (const c of COLS) await db.createCollection(c);
  });

  afterAll(async () => {
    await client?.close();
    await replSet?.stop();
  });

  beforeEach(async () => {
    for (const c of COLS) await db.collection(c).deleteMany({});
  });

  async function person(name, collegeId = "college-a") {
    const { insertedId } = await db.collection("user").insertOne({ name, collegeId, roles: ["student"] });
    return { id: String(insertedId), collegeId, roles: ["student"] };
  }

  it("stores the asset reference and serves a re-encoded URL with alt text", async () => {
    const author = await person("Author");
    const classmate = await person("Classmate");
    const id = await createPost(db, author, { kind: "photo", text: "Demo day", photo: { cloud: "test-cloud", publicId: "campuspod/posts/x/1", version: 3, width: 1200, height: 800, alt: "Team at the stage" } });
    const stored = await db.collection("posts").findOne({});
    expect(stored.photo).toEqual({ cloud: "test-cloud", publicId: "campuspod/posts/x/1", version: 3, width: 1200, height: 800, alt: "Team at the stage" });
    const view = await getPost(db, classmate, id);
    expect(view.kind).toBe("photo");
    expect(view.text).toBe("Demo day");
    expect(view.photo).toEqual({ src: "https://res.cloudinary.com/test-cloud/image/upload/f_auto,q_auto,c_limit,w_1200/v3/campuspod/posts/x/1", width: 1200, height: 800, alt: "Team at the stage" });
    expect((await feed(db, classmate)).posts[0].photo.src).toContain("/v3/");
  });

  it("other post kinds carry no photo", async () => {
    const author = await person("Author");
    const id = await createPost(db, author, "Just text");
    expect((await getPost(db, author, id)).photo).toBeNull();
  });

  it("the JSON post route can't create photo posts or attach assets", () => {
    expect(postCreateSchema.safeParse({ kind: "photo", text: "x", photo: { publicId: "someone-else" } }).success).toBe(false);
    expect(postPhotoSchema.safeParse({ text: "ok", alt: "a".repeat(201) }).success).toBe(false);
    expect(postPhotoSchema.safeParse({ text: "ok", publicId: "x" }).success).toBe(false);
    expect(postPhotoSchema.parse({})).toEqual({ text: "", alt: "" });
  });
});
