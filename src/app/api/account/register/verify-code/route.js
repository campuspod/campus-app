import { postRoute, rateLimited } from "@/lib/server/route";
import { verifyCodeSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { verifyChallenge } from "@/lib/server/challenges";

export const POST = postRoute({ schema: verifyCodeSchema, services: ["auth"] }, async ({ db, body, request }) => {
  const ip = await rateLimit(db, `verify:ip:${clientIp(request)}`, { max: 30, windowSec: 600 });
  if (ip.limited) return rateLimited(ip.retryAfter);
  const result = await verifyChallenge(db, { email: body.email, purpose: "register", code: body.code });
  if (!result.ok) {
    return result.reason === "invalid"
      ? apiError(400, "invalid_code", "That code isn't right. Check the email and try again.", {
          fields: { code: "That code isn't right." },
        })
      : apiError(410, "code_expired", "This code has expired or had too many attempts. Send a new code.");
  }
  return json({ verified: true });
});
