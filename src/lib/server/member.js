import "server-only";
import { getAuth } from "./auth";
import { apiError, assertSameOrigin } from "./http";
import { postRoute } from "./route";

/** Signed-in user for a route handler, or a 401 response. */
export async function getApiUser(request) {
  const auth = getAuth();
  if (!auth) return { user: null, error: apiError(503, "service_unavailable", "Sign-in isn't available yet.", { service: "auth" }) };
  let session = null;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    session = null;
  }
  if (!session) return { user: null, error: apiError(401, "unauthenticated", "Sign in to continue.") };
  return { user: session.user, error: null };
}

/**
 * Member JSON write: same-origin → session → schema → readiness → indexes →
 * handler. The session is checked before the body, so signed-out callers get
 * 401 and never see validation details. Errors carrying {status, code} map to
 * that HTTP status.
 */
export async function memberPost(request, schema, handler) {
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const { user, error } = await getApiUser(request);
  if (error) return error;
  const run = postRoute({ schema, services: ["database", "auth"] }, async ({ db, body }) => {
    try {
      return await handler({ db, body, user, userId: String(user.id) });
    } catch (err) {
      if (err && typeof err.status === "number" && typeof err.code === "string") {
        return apiError(err.status, err.code, err.message, err.service ? { service: err.service } : {});
      }
      throw err;
    }
  });
  return run(request);
}
