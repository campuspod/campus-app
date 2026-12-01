import { memberPost } from "@/lib/server/member";
import { resumeActionSchema } from "@/lib/server/schemas";
import { deleteResume } from "@/lib/server/learning";
import { json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, resumeActionSchema, async ({ db, userId }) => {
    await deleteResume(db, userId, id);
    return json({ ok: true });
  });
}
