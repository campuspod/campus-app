import { getMongoClient } from "@/lib/server/db";
import { memberPost } from "@/lib/server/member";
import { eventStudentSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { json } from "@/lib/server/http";
import { cancelRegistration, registerForEvent } from "@/lib/server/events";

export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, eventStudentSchema, async ({ db, body, userId }) => {
    const limit = await rateLimit(db, `event-rsvp:user:${userId}`, { max: 60, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const state =
      body.action === "register" ? await registerForEvent(getMongoClient(), db, userId, id) : await cancelRegistration(getMongoClient(), db, userId, id);
    return json({ state });
  });
}
