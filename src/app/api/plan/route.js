import { memberPost } from "@/lib/server/member";
import { planActionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { replan, saveSettings, setTaskDone, stopPlanning } from "@/lib/server/plan";
import { json } from "@/lib/server/http";

// F25: the session user's own study plan. The client sends settings and task ids only.
export async function POST(request) {
  return memberPost(request, planActionSchema, async ({ db, body, userId }) => {
    const limit = await rateLimit(db, `plan:user:${userId}`, { max: 120, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "settings") return json(await saveSettings(db, userId, body.values));
    if (body.action === "done") return json(await setTaskDone(db, userId, body));
    if (body.action === "replan") return json(await replan(db, userId));
    return json(await stopPlanning(db, userId));
  });
}
