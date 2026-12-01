import { ObjectId } from "mongodb";
import { imageRoute } from "@/lib/server/image-route";
import { readImageUpload } from "@/lib/server/images";
import { AVATAR_TRANSFORM, deliveryUrl, destroyImage, uploadImage } from "@/lib/server/cloudinary";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { apiError, json } from "@/lib/server/http";

/** One stored photo per member, always at this public id (F18). */
const avatarId = (userId) => `campuspod/avatars/${userId}`;

function userFilter(userId) {
  return ObjectId.isValid(userId) ? { _id: new ObjectId(userId) } : null;
}

/** Upload or replace your own profile photo (multipart, field "file"). */
export async function POST(request) {
  return imageRoute(request, async ({ db, userId }) => {
    const filter = userFilter(userId);
    if (!filter) return apiError(400, "invalid_user", "Your account can't have a photo.");
    const limit = await rateLimit(db, `avatar-upload:user:${userId}`, { max: 20, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const { bytes, mime } = await readImageUpload(request);
    const asset = await uploadImage(bytes, { publicId: avatarId(userId), overwrite: true, mime });
    const image = deliveryUrl(asset, AVATAR_TRANSFORM);
    await db.collection("user").updateOne(filter, { $set: { image, updatedAt: new Date() } });
    return json({ image });
  });
}

/** Remove your own profile photo; initials show again. */
export async function DELETE(request) {
  return imageRoute(request, async ({ db, userId }) => {
    const filter = userFilter(userId);
    if (!filter) return apiError(400, "invalid_user", "Your account can't have a photo.");
    await db.collection("user").updateOne(filter, { $unset: { image: "" }, $set: { updatedAt: new Date() } });
    await destroyImage(avatarId(userId));
    return json({ image: null });
  });
}
