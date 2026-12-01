import { memberPost } from "@/lib/server/member";
import { evidenceSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { createEvidence } from "@/lib/server/resume-builder";
import { json, requireServices } from "@/lib/server/http";

// Truthful evidence written by the student; private to them.
export async function POST(request) {
  return memberPost(request, evidenceSchema, async ({ db, body, userId }) => {
    const unavailable = requireServices("learning");
    if (unavailable) return unavailable;
    const limit = await rateLimit(db, `evidence:user:${userId}`, { max: 60, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    return json(await createEvidence(db, userId, body), 201);
  });
}
