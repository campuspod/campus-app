import { memberPost } from "@/lib/server/member";
import { draftCreateSchema } from "@/lib/server/schemas";
import { createDraft } from "@/lib/server/resume-builder";
import { json, requireServices } from "@/lib/server/http";

// Owner-only; requestId makes repeated "Build my résumé" clicks return one draft.
export async function POST(request) {
  return memberPost(request, draftCreateSchema, async ({ db, body, userId }) => {
    const unavailable = requireServices("learning");
    if (unavailable) return unavailable;
    const r = await createDraft(db, userId, body);
    return json({ ...r, next: `/learning/build/${r.id}` }, r.reused ? 200 : 201);
  });
}
