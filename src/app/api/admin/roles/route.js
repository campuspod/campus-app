import { adminPost } from "@/lib/server/admin";
import { roleGrantSchema } from "@/lib/server/schemas";
import { setFaculty, setRole } from "@/lib/server/roles";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return adminPost(request, roleGrantSchema, async ({ db, body, actorId }) => {
    const grant = body.action === "grant";
    if (body.role === "faculty") return json(await setFaculty(db, { email: body.email, collegeId: body.collegeId, grant, actorId }));
    return json(await setRole(db, { email: body.email, role: body.role, grant, actorId }));
  });
}
