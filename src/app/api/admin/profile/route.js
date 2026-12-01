import { adminPost } from "@/lib/server/admin";
import { staffProfileSchema } from "@/lib/server/schemas";
import { saveStaffProfile } from "@/lib/server/profiles";
import { json } from "@/lib/server/http";

// F33: an admin's own staff profile (name, designation, bio, LinkedIn). Audited.
export async function POST(request) {
  return adminPost(request, staffProfileSchema, async ({ db, body, actorId }) => {
    const profile = await saveStaffProfile(db, actorId, body);
    await db.collection("auditLog").insertOne({ at: new Date(), actorId: String(actorId), action: "admin.profile", target: { type: "user", id: String(actorId) }, details: { title: body.title } });
    return json({ profile });
  });
}
