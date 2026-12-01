import { getMongoClient } from "@/lib/server/db";
import { memberPost } from "@/lib/server/member";
import { hackathonStudentSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { json } from "@/lib/server/http";
import { registerTeam, submitRound } from "@/lib/server/hackathons";

export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, hackathonStudentSchema, async ({ db, body, user, userId }) => {
    const limit = await rateLimit(db, `hackathon:${body.action}:user:${userId}`, { max: 30, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "register") {
      await registerTeam(getMongoClient(), db, user, id, body.teamId);
      return json({ ok: true, next: "/hackathons/my" }, 201);
    }
    await submitRound(db, user, id, body);
    return json({ ok: true });
  });
}
