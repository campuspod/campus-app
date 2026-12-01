import { memberPost } from "@/lib/server/member";
import { quizStudentSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { saveAnswer, startAttempt, submitAttempt } from "@/lib/server/quizzes";
import { json } from "@/lib/server/http";

// Attempts are always the session user's own; scoring happens only here, from stored answers.
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, quizStudentSchema, async ({ db, body, userId }) => {
    const limit = await rateLimit(db, `quiz:user:${userId}`, { max: 600, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "start") {
      const a = await startAttempt(db, userId, id);
      return json({ status: a.status, deadline: a.deadline.toISOString() });
    }
    if (body.action === "answer") {
      await saveAnswer(db, userId, id, body.questionId, body.optionId);
      return json({ ok: true });
    }
    return json(await submitAttempt(db, userId, id, body.answers));
  });
}
