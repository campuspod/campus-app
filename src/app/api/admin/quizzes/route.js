import { adminPost } from "@/lib/server/admin";
import { quizCreateSchema } from "@/lib/server/schemas";
import { createQuiz } from "@/lib/server/quizzes";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return adminPost(request, quizCreateSchema, async ({ db, body, actorId }) => {
    const id = await createQuiz(db, actorId, body.values);
    return json({ id, next: `/admin/quizzes/${id}` }, 201);
  });
}
