import "server-only";
import { notFound } from "next/navigation";
import { getAuth, hasRole, requireUser } from "./auth";
import { apiError, assertSameOrigin } from "./http";
import { postRoute } from "./route";
import { getMongoClient } from "./db";

/** Pages: signed out → login; signed in without admin → 404 (don't reveal the area). */
export async function requireAdmin(nextPath = "/admin") {
  const user = await requireUser(nextPath);
  if (!hasRole(user, "admin")) notFound();
  return user;
}

/**
 * Routes: resolve the admin from the request cookies.
 * @returns {Promise<{user:any, error:null} | {user:null, error:Response}>}
 */
export async function getApiAdmin(request) {
  const auth = getAuth();
  if (!auth) return { user: null, error: apiError(503, "service_unavailable", "Sign-in isn't available yet.", { service: "auth" }) };
  let session = null;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    session = null;
  }
  if (!session) return { user: null, error: apiError(401, "unauthenticated", "Sign in to continue.") };
  if (!hasRole(session.user, "admin")) return { user: null, error: apiError(403, "forbidden", "Admins only.") };
  return { user: session.user, error: null };
}

/**
 * Admin JSON write: same-origin → admin session → schema → readiness → indexes
 * → handler. Errors carrying {status, code} (DecisionError, CmsError) map to
 * their HTTP status; anything else is a generic 500 from postRoute.
 */
export async function adminPost(request, schema, handler) {
  // Role before body: non-admins get 401/403 and never see validation details.
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const { user, error } = await getApiAdmin(request);
  if (error) return error;
  const run = postRoute({ schema, services: ["database", "auth"] }, async ({ db, body }) => {
    try {
      return await handler({ db, client: getMongoClient(), body, actorId: String(user.id) });
    } catch (err) {
      if (err && typeof err.status === "number" && typeof err.code === "string") {
        return apiError(err.status, err.code, err.message);
      }
      throw err;
    }
  });
  return run(request);
}
