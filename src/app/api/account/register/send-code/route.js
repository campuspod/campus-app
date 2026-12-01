import { postRoute, rateLimited } from "@/lib/server/route";
import { sendCodeSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { createChallenge, dropChallenge } from "@/lib/server/challenges";
import { sendCodeEmail } from "@/lib/server/email";
import { emailDomain } from "@/lib/shared/validators";

export const POST = postRoute({ schema: sendCodeSchema, services: ["auth", "email"] }, async ({ db, body, request }) => {
  const { email } = body;
  const ip = await rateLimit(db, `send-code:ip:${clientIp(request)}`, { max: 10, windowSec: 600 });
  if (ip.limited) return rateLimited(ip.retryAfter);

  const domain = emailDomain(email);
  const college = await db
    .collection("colleges")
    .findOne({ status: "approved", domains: domain }, { projection: { name: 1 } });
  if (!college) {
    return apiError(
      422,
      "unknown_domain",
      "We don't recognise this college email domain yet. Submit your college for review below.",
      { domain },
    );
  }
  if (await db.collection("user").findOne({ email }, { projection: { _id: 1 } })) {
    return apiError(409, "account_exists", "An account already uses this email. Log in or reset your password.");
  }

  const challenge = await createChallenge(db, { email, purpose: "register", collegeId: String(college._id) });
  if (!challenge.ok) return rateLimited(challenge.retryAfter);

  if (!(await sendCodeEmail(email, challenge.code, "register"))) {
    await dropChallenge(db, { email, purpose: "register" });
    return apiError(502, "email_failed", "We couldn't send the code. Please try again shortly.");
  }
  return json({ college: { name: college.name }, resendAfter: 60 });
});
