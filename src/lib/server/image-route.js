import "server-only";
import { getDb } from "./db";
import { ensureIndexes } from "./indexes";
import { apiError, assertSameOrigin, requireServices } from "./http";
import { getApiUser } from "./member";

/**
 * Member image route (F18): same-origin → database, auth, images → session →
 * handler. Errors carrying {status, code} map to that status; anything else is a
 * 500 with only the error name logged (never file contents or secrets).
 */
export async function imageRoute(request, handler) {
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const unavailable = requireServices("database", "auth", "images");
  if (unavailable) return unavailable;
  const { user, error } = await getApiUser(request);
  if (error) return error;
  try {
    const db = getDb();
    await ensureIndexes(db);
    return await handler({ db, user, userId: String(user.id) });
  } catch (err) {
    if (err && typeof err.status === "number" && typeof err.code === "string") {
      if (err.status === 503) return apiError(503, "service_unavailable", err.message, { service: "images" });
      return apiError(err.status, err.code, err.message);
    }
    console.error("[api] image upload failed:", err?.name || "Error");
    return apiError(500, "server_error", "Something went wrong. Please try again.");
  }
}
