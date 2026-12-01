import { adminPost } from "@/lib/server/admin";
import { quizAdminActionSchema } from "@/lib/server/schemas";
import { setQuizStatus, updateQuiz } from "@/lib/server/quizzes";
import { json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { id } = await params;
  return adminPost(request, quizAdminActionSchema, async ({ db, body, actorId }) => {
    if (body.action === "update") await updateQuiz(db, id, body.version, body.values);
    else await setQuizStatus(db, actorId, id, body.action);
    return json({ ok: true, next: `/admin/quizzes/${id}` });
  });
}
