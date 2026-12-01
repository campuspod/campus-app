import { memberPost } from "@/lib/server/member";
import { recallAnswerSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { answerRecall } from "@/lib/server/revision";
import { json } from "@/lib/server/http";

// F24: record one recall answer for the session user's own due item; the server scores it.
export async function POST(request) {
  return memberPost(request, recallAnswerSchema, async ({ db, body, userId }) => {
    const limit = await rateLimit(db, `revision:user:${userId}`, { max: 300, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    return json(await answerRecall(db, userId, body));
  });
}
