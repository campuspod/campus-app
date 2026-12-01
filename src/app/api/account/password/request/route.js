import { postRoute, rateLimited } from "@/lib/server/route";
import { resetRequestSchema } from "@/lib/server/schemas";
import { clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { createChallenge, dropChallenge } from "@/lib/server/challenges";
import { sendCodeEmail } from "@/lib/server/email";

const SAME_ANSWER = { message: "If an account uses this email, a reset code is on its way." };

export const POST = postRoute(
  { schema: resetRequestSchema, services: ["auth", "email"] },
  async ({ db, body, request }) => {
    const ip = await rateLimit(db, `reset:ip:${clientIp(request)}`, { max: 10, windowSec: 900 });
    if (ip.limited) return rateLimited(ip.retryAfter);
    const user = await db.collection("user").findOne({ email: body.email }, { projection: { _id: 1 } });
    // Same answer whether or not the account exists (no account enumeration).
    if (!user) return json(SAME_ANSWER);
    const challenge = await createChallenge(db, { email: body.email, purpose: "reset" });
    if (!challenge.ok) return rateLimited(challenge.retryAfter);
    if (!(await sendCodeEmail(body.email, challenge.code, "reset"))) {
      await dropChallenge(db, { email: body.email, purpose: "reset" });
    }
    return json(SAME_ANSWER);
  },
);
