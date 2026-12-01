import { ObjectId } from "mongodb";
import { headers } from "next/headers";
import { postRoute } from "@/lib/server/route";
import { completeSchema } from "@/lib/server/schemas";
import { apiError, json } from "@/lib/server/http";
import { consumeVerified } from "@/lib/server/challenges";
import { getAuth } from "@/lib/server/auth";
import { emailDomain } from "@/lib/shared/validators";

export const POST = postRoute({ schema: completeSchema, services: ["auth"] }, async ({ db, body }) => {
  const { email, password, mobile } = body;
  // Single use: of concurrent completes for one email, only one obtains the challenge.
  const challenge = await consumeVerified(db, { email, purpose: "register" });
  if (!challenge) {
    return apiError(409, "not_verified", "Verify your college email before completing registration.");
  }
  // College comes from the server-side challenge and must still be approved for this domain.
  const college = ObjectId.isValid(challenge.collegeId)
    ? await db.collection("colleges").findOne({
        _id: new ObjectId(challenge.collegeId),
        status: "approved",
        domains: emailDomain(email),
      })
    : null;
  if (!college) return apiError(409, "college_unavailable", "Your college is no longer open for registration.");

  let res = null;
  try {
    res = await getAuth().api.signUpEmail({
      body: { email, password, name: "" },
      headers: await headers(),
      asResponse: true,
    });
  } catch {
    res = null;
  }
  if (!res?.ok) return apiError(409, "account_exists", "An account already uses this email. Log in instead.");

  await db.collection("user").updateOne(
    { email },
    { $set: { emailVerified: true, collegeId: String(college._id), roles: ["student"], mobile: mobile || null } },
  );
  const out = json({ next: "/profile/setup" }, 201);
  for (const cookie of res.headers.getSetCookie()) out.headers.append("set-cookie", cookie);
  return out;
});
