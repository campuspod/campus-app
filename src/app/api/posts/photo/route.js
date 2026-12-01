import { randomBytes } from "node:crypto";
import { imageRoute } from "@/lib/server/image-route";
import { readImageUpload } from "@/lib/server/images";
import { uploadImage } from "@/lib/server/cloudinary";
import { postPhotoSchema } from "@/lib/server/schemas";
import { createPost } from "@/lib/server/posts";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { apiError, json } from "@/lib/server/http";

/** Photo post (multipart: file, text?, alt?). The upload and the post are always the caller's own (F18). */
export async function POST(request) {
  return imageRoute(request, async ({ db, user, userId }) => {
    const limit = await rateLimit(db, `post:user:${userId}`, { max: 10, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const { bytes, mime, form } = await readImageUpload(request);
    const fields = postPhotoSchema.safeParse({
      text: typeof form.get("text") === "string" ? form.get("text") : "",
      alt: typeof form.get("alt") === "string" ? form.get("alt") : "",
    });
    if (!fields.success) {
      const issue = fields.error.issues[0];
      return apiError(400, "validation_failed", issue.message, { fields: { [issue.path.join(".") || "_"]: issue.message } });
    }
    const publicId = `campuspod/posts/${userId}/${randomBytes(8).toString("hex")}`;
    const asset = await uploadImage(bytes, { publicId, mime });
    const id = await createPost(db, user, { kind: "photo", text: fields.data.text, photo: { ...asset, alt: fields.data.alt } });
    return json({ id }, 201);
  });
}
