import { memberPost } from "@/lib/server/member";
import { hackathonCreateSchema } from "@/lib/server/schemas";
import { createHackathon } from "@/lib/server/hackathons";
import { json } from "@/lib/server/http";

export async function POST(request) {
  return memberPost(request, hackathonCreateSchema, async ({ db, body, user }) => {
    const id = await createHackathon(db, user, body.values);
    return json({ id, next: `/organizer/${id}` }, 201);
  });
}
