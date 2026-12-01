import { memberPost } from "@/lib/server/member";
import { analyzeSchema } from "@/lib/server/schemas";
import { analyze } from "@/lib/server/learning";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { json, requireServices } from "@/lib/server/http";

// requestId makes repeated clicks/retries of the same submission return one analysis.
export async function POST(request) {
  return memberPost(request, analyzeSchema, async ({ db, body, userId }) => {
    const unavailable = requireServices("learning");
    if (unavailable) return unavailable;
    const limit = await rateLimit(db, `analyze:user:${userId}`, { max: 30, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const result = await analyze(db, userId, body);
    return json(result, result.reused ? 200 : 201);
  });
}
