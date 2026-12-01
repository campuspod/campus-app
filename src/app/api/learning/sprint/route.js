import { memberPost } from "@/lib/server/member";
import { sprintActionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { endSprint, recordLocalPractice, saveEvidence, setOnProfile, startSprint, taskAction } from "@/lib/server/sprints";
import { json } from "@/lib/server/http";

// Owner-only: every sprint lookup filters by the session user's id.
export async function POST(request) {
  return memberPost(request, sprintActionSchema, async ({ db, body, userId }) => {
    const limit = await rateLimit(db, `sprint:user:${userId}`, { max: 120, windowSec: 600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    switch (body.action) {
      case "start": {
        const starts = await rateLimit(db, `sprint-start:user:${userId}`, { max: 10, windowSec: 86400 });
        if (starts.limited) return rateLimited(starts.retryAfter);
        const r = await startSprint(db, userId, body);
        // No task id: the page opens the synced next action (a result may already exist).
        return json({ ...r, next: "/learning#sprint-task" });
      }
      case "task":
        return json(await taskAction(db, userId, body.sprintId, body));
      case "local":
        return json(await recordLocalPractice(db, userId, body));
      case "evidence":
        return json(await saveEvidence(db, userId, body.sprintId, body));
      case "profile":
        return json(await setOnProfile(db, userId, body.sprintId, body.value));
      default:
        return json(await endSprint(db, userId, body.sprintId));
    }
  });
}
