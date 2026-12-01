import { postRoute, rateLimited } from "@/lib/server/route";
import { collegeRequestSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";

export const POST = postRoute({ schema: collegeRequestSchema, services: ["database"] }, async ({ db, body, request }) => {
  const ip = await rateLimit(db, `college-request:ip:${clientIp(request)}`, { max: 5, windowSec: 3600 });
  if (ip.limited) return rateLimited(ip.retryAfter);
  const approved = await db
    .collection("colleges")
    .findOne({ status: "approved", domains: body.domain }, { projection: { _id: 1 } });
  if (approved) {
    return apiError(409, "already_approved", "This college is already approved. Create your account with your college email.");
  }
  try {
    await db.collection("collegeRequests").insertOne({
      name: body.name,
      website: body.website,
      domain: body.domain,
      status: "pending",
      submittedAt: new Date(),
    });
  } catch (err) {
    if (err?.code !== 11000) throw err; // a pending request for this domain already exists
    return json({ status: "pending", message: "This college is already waiting for review." });
  }
  return json(
    {
      status: "pending",
      message: "Thanks — an admin will review this college. You'll still verify your own email when you register.",
    },
    201,
  );
});
