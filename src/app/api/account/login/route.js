import { headers } from "next/headers";
import { postRoute, rateLimited } from "@/lib/server/route";
import { loginSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { getAuth } from "@/lib/server/auth";

export const POST = postRoute({ schema: loginSchema, services: ["auth"] }, async ({ db, body, request }) => {
  const ip = await rateLimit(db, `login:ip:${clientIp(request)}`, { max: 20, windowSec: 900 });
  if (ip.limited) return rateLimited(ip.retryAfter);
  const acct = await rateLimit(db, `login:email:${body.email}`, { max: 8, windowSec: 900 });
  if (acct.limited) return rateLimited(acct.retryAfter);

  let res = null;
  try {
    res = await getAuth().api.signInEmail({
      body: { email: body.email, password: body.password },
      headers: await headers(),
      asResponse: true,
    });
  } catch {
    res = null;
  }
  if (!res?.ok) return apiError(401, "invalid_credentials", "That email and password don't match.");
  const out = json({ next: "/home" });
  for (const cookie of res.headers.getSetCookie()) out.headers.append("set-cookie", cookie);
  return out;
});
