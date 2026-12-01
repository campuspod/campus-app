import { memberPost } from "@/lib/server/member";
import { moduleActionSchema } from "@/lib/server/schemas";
import { moduleAction } from "@/lib/server/learning-progress";
import { apiError, json } from "@/lib/server/http";

// Progress is per signed-in student; the checkpoint is graded on the server.
export async function POST(request, { params }) {
  const { skill } = await params;
  return memberPost(request, moduleActionSchema, async ({ db, body, userId }) => {
    if (!/^[a-z0-9-]{1,40}$/.test(skill)) return apiError(404, "no_module", "There's no lesson for this skill yet.");
    return json(await moduleAction(db, userId, skill, body));
  });
}
