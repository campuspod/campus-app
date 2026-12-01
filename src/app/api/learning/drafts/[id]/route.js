import { memberPost } from "@/lib/server/member";
import { draftActionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { applyEvidence, applySuggestion, recheck, saveDraft, undoApplied } from "@/lib/server/resume-builder";
import { json, requireServices } from "@/lib/server/http";

// Every action loads the draft by {_id, userId}: another student's id is a 404.
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, draftActionSchema, async ({ db, body, userId }) => {
    const unavailable = requireServices("learning");
    if (unavailable) return unavailable;
    const limit = await rateLimit(db, `draft:user:${userId}`, { max: 300, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    switch (body.action) {
      case "save":
        return json(await saveDraft(db, userId, id, body));
      case "apply":
        return json(await applySuggestion(db, userId, id, body));
      case "apply_evidence":
        return json(await applyEvidence(db, userId, id, body));
      case "undo":
        return json(await undoApplied(db, userId, id, body));
      default: {
        const r = await recheck(db, userId, id, body);
        return json({ ...r, next: r.status === "completed" ? `/learning/compare/${r.id}` : `/learning/${r.id}` }, r.reused ? 200 : 201);
      }
    }
  });
}
