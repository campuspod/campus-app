import { memberPost } from "@/lib/server/member";
import { eventOrganizerActionSchema } from "@/lib/server/schemas";
import { cancelEvent, publishEvent, updateEvent } from "@/lib/server/events";
import { json } from "@/lib/server/http";

// Ownership (organizerIds or admin) is re-checked inside each action.
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, eventOrganizerActionSchema, async ({ db, body, user }) => {
    if (body.action === "update") {
      await updateEvent(db, user, id, body.version, body.values);
      return json({ ok: true, next: `/organizer/events/${id}` });
    }
    if (body.action === "publish") await publishEvent(db, user, id);
    else await cancelEvent(db, user, id, body.reason);
    return json({ ok: true });
  });
}
