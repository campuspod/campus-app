import { memberPost } from "@/lib/server/member";
import { profileSchema } from "@/lib/server/schemas";
import { saveProfile } from "@/lib/server/profiles";
import { json } from "@/lib/server/http";

// Owner-only: the profile written is always the session user's own.
export async function POST(request) {
  return memberPost(request, profileSchema, async ({ db, body, userId }) => {
    await saveProfile(db, userId, body.values);
    return json({ next: `/profile/${userId}` });
  });
}
