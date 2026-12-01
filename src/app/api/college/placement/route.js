import { getApiUser } from "@/lib/server/member";
import { apiError, assertSameOrigin, json } from "@/lib/server/http";
import { postRoute, rateLimited } from "@/lib/server/route";
import { rateLimit } from "@/lib/server/rate-limit";
import { getMongoClient } from "@/lib/server/db";
import { facultyCollegeId } from "@/lib/server/college-dashboard";
import { placementActionSchema } from "@/lib/server/schemas";
import { decideVerification, importDrives, previewDrives } from "@/lib/server/placement";

/**
 * F28 placement office (faculty only, own college only): same-origin → session → faculty role →
 * schema → readiness → handler. The college always comes from the session, never the body.
 */
export async function POST(request) {
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const { user, error } = await getApiUser(request);
  if (error) return error;
  const collegeId = facultyCollegeId(user);
  if (!collegeId) return apiError(403, "forbidden", "Only your college's placement office can do this.");
  const run = postRoute({ schema: placementActionSchema, services: ["database", "auth"] }, async ({ db, body }) => {
    const limit = await rateLimit(db, `placement:user:${user.id}`, { max: 60, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    try {
      if (body.action === "preview") return json(await previewDrives(db, collegeId, body.csv));
      if (body.action === "import") return json(await importDrives(getMongoClient(), db, user.id, collegeId, body.csv), 201);
      return json(await decideVerification(db, user.id, collegeId, body));
    } catch (err) {
      if (err && typeof err.status === "number" && typeof err.code === "string") return apiError(err.status, err.code, err.message, err.preview ? { preview: err.preview } : {});
      throw err;
    }
  });
  return run(request);
}
