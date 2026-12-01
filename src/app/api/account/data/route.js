import { NextResponse } from "next/server";
import { getAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ensureIndexes } from "@/lib/server/indexes";
import { apiError, assertSameOrigin, json, parseBody, requireServices } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { privacyActionSchema } from "@/lib/server/schemas";
import { audit, cancelAccountDeletion, deleteLearningData, exportData, isFresh, requestAccountDeletion } from "@/lib/server/privacy";

/**
 * F29 "Your data". Owner-only; export and deletion need a sign-in from the last 15 minutes
 * (MVP Kit: reauthenticated owner). Every action is audited.
 */
async function freshUser(request) {
  const unavailable = requireServices("database", "auth");
  if (unavailable) return { error: unavailable };
  let s = null;
  try {
    s = await getAuth().api.getSession({ headers: request.headers });
  } catch {
    s = null;
  }
  if (!s) return { error: apiError(401, "unauthenticated", "Sign in to continue.") };
  if (!isFresh(s.session)) return { error: apiError(403, "reauth_required", "For your security, sign out and sign in again, then try within 15 minutes.") };
  return { user: s.user };
}

export async function GET(request) {
  const { user, error } = await freshUser(request);
  if (error) return error;
  try {
    const db = getDb();
    await ensureIndexes(db);
    const limit = await rateLimit(db, `export:user:${user.id}`, { max: 5, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const body = await exportData(db, user.id);
    await audit(db, user.id, "account.export");
    return new NextResponse(JSON.stringify(body, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="campus-pod-data-${body.exportedAt.slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api] /api/account/data export failed:", err?.name || "Error");
    return apiError(500, "server_error", "Couldn't prepare your export. Please try again.");
  }
}

export async function POST(request) {
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const { user, error } = await freshUser(request);
  if (error) return error;
  const { data: body, error: invalid } = await parseBody(request, privacyActionSchema);
  if (invalid) return invalid;
  try {
    const db = getDb();
    await ensureIndexes(db);
    const limit = await rateLimit(db, `privacy:user:${user.id}`, { max: 20, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    if (body.action === "delete_learning") {
      const deleted = await deleteLearningData(db, user.id);
      await audit(db, user.id, "account.delete_learning_data", { deleted });
      return json({ deleted });
    }
    if (body.action === "request_deletion") {
      const status = await requestAccountDeletion(db, user.id);
      await audit(db, user.id, "account.deletion_requested");
      return json({ status });
    }
    const status = await cancelAccountDeletion(db, user.id);
    await audit(db, user.id, "account.deletion_cancelled");
    return json({ status });
  } catch (err) {
    console.error("[api] /api/account/data failed:", err?.name || "Error");
    return apiError(500, "server_error", "Something went wrong. Please try again.");
  }
}
