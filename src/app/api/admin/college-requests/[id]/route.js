import { adminPost } from "@/lib/server/admin";
import { collegeDecisionSchema } from "@/lib/server/schemas";
import { json } from "@/lib/server/http";
import { decideCollegeRequest } from "@/lib/server/colleges";

export async function POST(request, { params }) {
  const { id } = await params;
  return adminPost(request, collegeDecisionSchema, async ({ db, client, body, actorId }) =>
    json(
      await decideCollegeRequest(client, db, {
        requestId: id,
        decision: body.decision,
        name: body.name,
        reason: body.reason,
        actorId,
      }),
    ),
  );
}
