import { memberPost } from "@/lib/server/member";
import { teamCreateSchema } from "@/lib/server/schemas";
import { createTeam } from "@/lib/server/teams";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return memberPost(request, teamCreateSchema, async ({ db, body, user, userId }) => {
    const limit = await rateLimit(db, `team-create:user:${userId}`, { max: 10, windowSec: 86400 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const id = await createTeam(db, user, body.values);
    return json({ id, next: `/teams/${id}` }, 201);
  });
}
