import { memberPost } from "@/lib/server/member";
import { notificationActionSchema } from "@/lib/server/schemas";
import { markAllRead, markRead, savePrefs } from "@/lib/server/notifications";
import { isReady } from "@/lib/server/readiness";
import { json } from "@/lib/server/http";

// Every action is scoped to the session user's own notifications and preferences.
export async function POST(request) {
  return memberPost(request, notificationActionSchema, async ({ db, body, userId }) => {
    if (body.action === "read") return json({ link: await markRead(db, userId, body.id) });
    if (body.action === "readAll") return json({ updated: await markAllRead(db, userId) });
    return json({ prefs: await savePrefs(db, userId, body.prefs, { emailAvailable: isReady("email") }) });
  });
}
