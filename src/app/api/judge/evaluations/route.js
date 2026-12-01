import { memberPost } from "@/lib/server/member";
import { evaluationSchema } from "@/lib/server/schemas";
import { saveEvaluation } from "@/lib/server/hackathons";
import { json } from "@/lib/server/http";

// Assignment is checked inside saveEvaluation against the hackathon's judgeIds.
export async function POST(request) {
  return memberPost(request, evaluationSchema, async ({ db, body, userId }) => json(await saveEvaluation(db, userId, body)));
}
