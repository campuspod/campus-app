import "server-only";
import { getDb } from "./db";
import { ensureIndexes } from "./indexes";
import { apiError, assertSameOrigin, parseBody, requireServices } from "./http";
import { featureOffResponse } from "./features";

/**
 * Wrap a mutating JSON route: same-origin check → schema → service readiness →
 * indexes → handler. Unexpected failures return a generic 500 without details.
 * @param {{schema:import("zod").ZodType, services:string[]}} opts
 * @param {(ctx:{db:import("mongodb").Db, body:any, request:Request}) => Promise<Response>} handler
 */
export function postRoute({ schema, services = ["database"] }, handler) {
  return async function POST(request) {
    const bad = assertSameOrigin(request);
    if (bad) return bad;
    const { data, error } = await parseBody(request, schema);
    if (error) return error;
    const unavailable = requireServices(...services);
    if (unavailable) return unavailable;
    try {
      const db = getDb();
      // F21: a student section that is turned off answers 503 feature_disabled; nothing is written.
      const off = await featureOffResponse(db, new URL(request.url).pathname);
      if (off) return off;
      await ensureIndexes(db);
      return await handler({ db, body: data, request });
    } catch (err) {
      console.error(`[api] ${new URL(request.url).pathname} failed:`, err?.name || "Error", err?.code ?? "");
      return apiError(500, "server_error", "Something went wrong. Your input is kept; please try again.");
    }
  };
}

export function rateLimited(retryAfter) {
  return apiError(429, "rate_limited", `Too many attempts. Try again in ${retryAfter} seconds.`, { retryAfter });
}
