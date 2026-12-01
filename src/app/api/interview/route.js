import { memberPost } from "@/lib/server/member";
import { interviewActionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { rateSession, saveAnswer, startSession, submitSession } from "@/lib/server/interviews";
import { json } from "@/lib/server/http";

// F27: the session user's own interview practice. Key points are revealed only after submit.
export async function POST(request) {
  return memberPost(request, interviewActionSchema, async ({ db, body, user, userId }) => {
    const limit = await rateLimit(db, `interview:user:${userId}`, { max: 300, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "start") return json({ session: await startSession(db, user, body) });
    if (body.action === "answer") return json(await saveAnswer(db, userId, body));
    if (body.action === "submit") return json({ session: await submitSession(db, userId, body) });
    return json({ session: await rateSession(db, userId, body) });
  });
}
