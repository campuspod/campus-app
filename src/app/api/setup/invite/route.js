import { headers } from "next/headers";
import { postRoute, rateLimited } from "@/lib/server/route";
import { inviteSetupSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { getAuth } from "@/lib/server/auth";
import { claimInvite, finishInvite, peekInvite, releaseInvite } from "@/lib/server/invites";

// F30: one-time invite → the invited person sets their own password; student account, email verified by the link.
export const POST = postRoute({ schema: inviteSetupSchema, services: ["auth"] }, async ({ db, body, request }) => {
  const ip = await rateLimit(db, `invite:ip:${clientIp(request)}`, { max: 10, windowSec: 900 });
  if (ip.limited) return rateLimited(ip.retryAfter);
  try {
    if (body.action === "peek") return json(await peekInvite(db, body.token));
    const inv = await claimInvite(db, body.token).catch(async (e) => {
      if (e?.code === "account_exists") await releaseInvite(db, body.token);
      throw e;
    });
    let res = null;
    try {
      res = await getAuth().api.signUpEmail({ body: { email: inv.email, password: body.password, name: inv.name }, headers: await headers(), asResponse: true });
    } catch {
      res = null;
    }
    if (!res?.ok) {
      await releaseInvite(db, body.token);
      return apiError(500, "invite_create_failed", "The account couldn't be created. Please try again.");
    }
    await finishInvite(db, inv);
    const out = json({ next: "/profile/setup" }, 201);
    for (const cookie of res.headers.getSetCookie()) out.headers.append("set-cookie", cookie);
    return out;
  } catch (e) {
    if (e && typeof e.status === "number" && typeof e.code === "string") return apiError(e.status, e.code, e.message);
    throw e;
  }
});
