import { memberPost } from "@/lib/server/member";
import { eventCreateSchema } from "@/lib/server/schemas";
import { createEvent } from "@/lib/server/events";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return memberPost(request, eventCreateSchema, async ({ db, body, user }) => {
    const id = await createEvent(db, user, body.values);
    return json({ id, next: `/organizer/events/${id}` }, 201);
  });
}
