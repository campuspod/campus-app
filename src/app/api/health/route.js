import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Operator health check: which services are configured/reachable, as booleans
 * only (no versions, hosts or secrets). 200 when the database is reachable,
 * 503 otherwise so load balancers can act on it.
 */
export async function GET() {
  let database = false;
  if (isReady("database")) {
    try {
      const res = await Promise.race([
        getDb().command({ ping: 1 }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000)),
      ]);
      database = res?.ok === 1;
    } catch {
      database = false;
    }
  }
  const services = {
    database,
    auth: isReady("auth"),
    email: isReady("email"),
    uploads: isReady("uploads"),
    images: isReady("images"),
    judge: isReady("judge"),
  };
  return json({ ok: database, services }, database ? 200 : 503);
}
