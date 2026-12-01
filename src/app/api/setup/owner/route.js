import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { postRoute, rateLimited } from "@/lib/server/route";
import { ownerSetupSchema } from "@/lib/server/schemas";
import { apiError, clientIp, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { getAuth } from "@/lib/server/auth";

const OWNER_ROLES = ["owner", "admin"];

export const POST = postRoute({ schema: ownerSetupSchema, services: ["auth"] }, async ({ db, body, request }) => {
  const ip = await rateLimit(db, `owner-setup:ip:${clientIp(request)}`, { max: 10, windowSec: 900 });
  if (ip.limited) return rateLimited(ip.retryAfter);

  // Claim the single setup record atomically: valid hash, unexpired, unused.
  const claim = await db.collection("ownerSetup").findOneAndUpdate(
    {
      _id: "owner",
      usedAt: null,
      expiresAt: { $gt: new Date() },
      tokenHash: createHash("sha256").update(body.token).digest("hex"),
    },
    { $set: { usedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!claim) {
    return apiError(410, "setup_link_invalid", "This setup link is invalid, expired or already used. Ask the operator to run owner setup again.");
  }
  if (await db.collection("user").findOne({ roles: "owner" }, { projection: { _id: 1 } })) {
    return apiError(409, "owner_exists", "An owner already exists.");
  }

  const users = db.collection("user");
  const existing = await users.findOne({ email: claim.email }, { projection: { _id: 1 } });
  if (existing) {
    // Existing account: grant roles only; its password stays unchanged.
    await users.updateOne(
      { _id: existing._id },
      { $addToSet: { roles: { $each: OWNER_ROLES } }, $set: { emailVerified: true } },
    );
    return json({ next: "/login?next=/admin", message: "Owner role granted. Log in with your existing password." });
  }

  let res = null;
  try {
    res = await getAuth().api.signUpEmail({
      body: { email: claim.email, password: body.password, name: body.name },
      headers: await headers(),
      asResponse: true,
    });
  } catch {
    res = null;
  }
  if (!res?.ok) {
    await db.collection("ownerSetup").updateOne({ _id: "owner" }, { $set: { usedAt: null } }); // allow a retry
    return apiError(500, "owner_create_failed", "The owner account couldn't be created. Please try again.");
  }
  await users.updateOne({ email: claim.email }, { $set: { emailVerified: true, roles: OWNER_ROLES } });
  const out = json({ next: "/admin" }, 201);
  for (const cookie of res.headers.getSetCookie()) out.headers.append("set-cookie", cookie);
  return out;
});
