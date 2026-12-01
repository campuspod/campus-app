import { adminPost } from "@/lib/server/admin";
import { dsaAdminActionSchema } from "@/lib/server/schemas";
import { setProblemStatus, updateProblem } from "@/lib/server/dsa";
import { json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { id } = await params;
  return adminPost(request, dsaAdminActionSchema, async ({ db, body, actorId }) => {
    if (body.action === "update") await updateProblem(db, id, body.version, body.values);
    else await setProblemStatus(db, actorId, id, body.action);
    return json({ ok: true, next: `/admin/dsa/${id}` });
  });
}
