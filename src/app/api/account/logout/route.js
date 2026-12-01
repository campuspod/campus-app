import { headers } from "next/headers";
import { getAuth } from "@/lib/server/auth";
import { assertSameOrigin, json, requireServices } from "@/lib/server/http";

export async function POST(request) {
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const unavailable = requireServices("auth");
  if (unavailable) return unavailable;
  const res = await getAuth().api.signOut({ headers: await headers(), asResponse: true });
  const out = json({ next: "/" });
  for (const cookie of res.headers.getSetCookie()) out.headers.append("set-cookie", cookie);
  return out;
}
