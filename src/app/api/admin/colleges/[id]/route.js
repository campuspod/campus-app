import { adminPost } from "@/lib/server/admin";
import { collegeRegionSchema } from "@/lib/server/schemas";
import { setCollegeRegion } from "@/lib/server/college-dashboard";
import { json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { id } = await params;
  return adminPost(request, collegeRegionSchema, async ({ db, body, actorId }) => {
    await setCollegeRegion(db, actorId, id, body.region);
    return json({ ok: true, region: body.region });
  });
}
