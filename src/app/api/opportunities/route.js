import { memberPost } from "@/lib/server/member";
import { opportunityStudentSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { requestVerification, saveDetails, trackApplication } from "@/lib/server/applications";
import { json } from "@/lib/server/http";

// F26: the session user's own eligibility details and application tracking (self-reported).
export async function POST(request) {
  return memberPost(request, opportunityStudentSchema, async ({ db, body, user, userId }) => {
    const limit = await rateLimit(db, `opp:user:${userId}`, { max: 120, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "details") return json({ details: await saveDetails(db, userId, body.values) });
    if (body.action === "request_verification") return json({ application: await requestVerification(db, user, body.opportunityId) });
    return json({ application: await trackApplication(db, user, body) });
  });
}
