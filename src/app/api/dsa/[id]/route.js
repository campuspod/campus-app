import { memberPost } from "@/lib/server/member";
import { dsaStudentSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { evaluate, saveDraft } from "@/lib/server/dsa";
import { attemptEvent, startAttempt, submitAttempt } from "@/lib/server/dsa-attempts";
import { json } from "@/lib/server/http";

// Drafts, attempts and submissions are always the session user's own. Code runs only on the external judge.
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, dsaStudentSchema, async ({ db, body, userId }) => {
    if (body.action === "draft") {
      const limit = await rateLimit(db, `dsa-draft:user:${userId}`, { max: 600, windowSec: 3600 });
      if (limit.limited) return rateLimited(limit.retryAfter);
      await saveDraft(db, userId, id, body.language, body.code);
      return json({ ok: true });
    }
    if (body.action === "attempt") {
      const limit = await rateLimit(db, `dsa-attempt:user:${userId}`, { max: 120, windowSec: 600 });
      if (limit.limited) return rateLimited(limit.retryAfter);
      if (body.op === "start") {
        const starts = await rateLimit(db, `dsa-attempt-start:user:${userId}`, { max: 10, windowSec: 3600 });
        if (starts.limited) return rateLimited(starts.retryAfter);
        return json({ attempt: await startAttempt(db, userId, id, body.language) });
      }
      return json({ attempt: await attemptEvent(db, userId, id, body.attemptId, body.op, body.reason) });
    }
    const limit = await rateLimit(db, `dsa-run:user:${userId}`, { max: 20, windowSec: 600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "submit" && body.attemptId) {
      return json(await submitAttempt(db, userId, id, { attemptId: body.attemptId, submitKey: body.submitKey, language: body.language, code: body.code }));
    }
    return json(await evaluate(db, userId, id, { kind: body.action, language: body.language, code: body.code }));
  });
}
