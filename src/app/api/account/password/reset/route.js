import { postRoute, rateLimited } from "@/lib/server/route";
import { resetSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { consumeVerified, verifyChallenge } from "@/lib/server/challenges";
import { getAuth } from "@/lib/server/auth";

export const POST = postRoute({ schema: resetSchema, services: ["auth"] }, async ({ db, body, request }) => {
  const ip = await rateLimit(db, `reset-verify:ip:${clientIp(request)}`, { max: 30, windowSec: 900 });
  if (ip.limited) return rateLimited(ip.retryAfter);
  const check = await verifyChallenge(db, { email: body.email, purpose: "reset", code: body.code });
  if (!check.ok) {
    return check.reason === "invalid"
      ? apiError(400, "invalid_code", "That code isn't right.", { fields: { code: "That code isn't right." } })
      : apiError(410, "code_expired", "This code has expired or had too many attempts. Request a new code.");
  }
  if (!(await consumeVerified(db, { email: body.email, purpose: "reset" }))) {
    return apiError(410, "code_expired", "This code was already used. Request a new code.");
  }
  const ctx = await getAuth().$context;
  const found = await ctx.internalAdapter.findUserByEmail(body.email);
  if (!found?.user) return apiError(410, "code_expired", "Request a new code.");
  await ctx.internalAdapter.updatePassword(found.user.id, await ctx.password.hash(body.password));
  await ctx.internalAdapter.deleteUserSessions(found.user.id); // revoke every session
  return json({ next: "/login" });
});
