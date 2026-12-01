import { memberPost } from "@/lib/server/member";
import { analysisActionSchema } from "@/lib/server/schemas";
import { deleteAnalysis, setUserKnows } from "@/lib/server/learning";
import { json } from "@/lib/server/http";

// Owner-only: every lookup filters by the session user's id.
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, analysisActionSchema, async ({ db, body, userId }) => {
    if (body.action === "delete") {
      await deleteAnalysis(db, userId, id);
      return json({ ok: true, next: "/learning" });
    }
    await setUserKnows(db, userId, id, body.skill, body.value);
    return json({ ok: true });
  });
}
