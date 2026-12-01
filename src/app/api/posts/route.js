import { memberPost } from "@/lib/server/member";
import { postCreateSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { createPost } from "@/lib/server/posts";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return memberPost(request, postCreateSchema, async ({ db, body, user, userId }) => {
    const limit = await rateLimit(db, `post:user:${userId}`, { max: 10, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    return json({ id: await createPost(db, user, body) }, 201);
  });
}
