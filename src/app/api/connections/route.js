import { memberPost } from "@/lib/server/member";
import { connectionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { json } from "@/lib/server/http";
import { removeConnection, requestConnection, respondToRequest, withdrawRequest } from "@/lib/server/connections";

export async function POST(request) {
  return memberPost(request, connectionSchema, async ({ db, body, userId }) => {
    if (body.action === "request") {
      const limit = await rateLimit(db, `connect:user:${userId}`, { max: 40, windowSec: 3600 });
      if (limit.limited) return rateLimited(limit.retryAfter);
    }
    const handlers = {
      request: () => requestConnection(db, userId, body.userId),
      accept: () => respondToRequest(db, userId, body.userId, true),
      decline: () => respondToRequest(db, userId, body.userId, false),
      withdraw: () => withdrawRequest(db, userId, body.userId),
      remove: () => removeConnection(db, userId, body.userId),
    };
    return json({ state: await handlers[body.action]() });
  });
}
