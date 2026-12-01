import { adminPost } from "@/lib/server/admin";
import { dsaCreateSchema } from "@/lib/server/schemas";
import { createProblem } from "@/lib/server/dsa";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return adminPost(request, dsaCreateSchema, async ({ db, body, actorId }) => {
    const id = await createProblem(db, actorId, body.values);
    return json({ id, next: `/admin/dsa/${id}` }, 201);
  });
}
