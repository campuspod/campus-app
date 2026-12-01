import { messageThreadQuery as threadQuery, messageWriteSchema } from "@/lib/server/schemas";
import { getDb } from "@/lib/server/db";
import { ensureIndexes } from "@/lib/server/indexes";
import { apiError, json, requireServices } from "@/lib/server/http";
import { getApiUser, memberPost } from "@/lib/server/member";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { inbox, openThread, resolveThread, writeMessage } from "@/lib/server/messages";
import { featureOffResponse } from "@/lib/server/features";


function mapError(err) {
  if (err && typeof err.status === "number" && typeof err.code === "string") return apiError(err.status, err.code, err.message);
  console.error("[api] /api/messages failed:", err?.name || "Error", err?.code ?? "");
  return apiError(500, "server_error", "Something went wrong. Please try again.");
}

/** Inbox, or one conversation with `?kind=&id=`. */
export async function GET(request) {
  const unavailable = requireServices("database", "auth");
  if (unavailable) return unavailable;
  const { user, error } = await getApiUser(request);
  if (error) return error;
  const params = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const db = getDb();
    const off = await featureOffResponse(db, new URL(request.url).pathname);
    if (off) return off;
    await ensureIndexes(db);
    if (!Object.keys(params).length) return json(await inbox(db, user.id));
    const q = threadQuery.safeParse(params);
    if (!q.success) return apiError(404, "not_found", "This conversation isn't available.");
    return json(await openThread(db, user.id, q.data.kind, q.data.id));
  } catch (err) {
    return mapError(err);
  }
}

export async function POST(request) {
  return memberPost(request, messageWriteSchema, async ({ db, userId, body }) => {
    if (body.action === "send") {
      const limit = await rateLimit(db, `messages:send:${userId}`, { max: 30, windowSec: 60 });
      if (limit.limited) return rateLimited(limit.retryAfter);
      // Requests are capped separately so nobody can cold-message the whole campus.
      if (body.kind === "direct") {
        const thread = await resolveThread(db, userId, body.kind, body.id);
        if (thread.state === "can_request") {
          const daily = await rateLimit(db, `messages:request:${userId}`, { max: 20, windowSec: 86400 });
          if (daily.limited) return rateLimited(daily.retryAfter);
        }
      }
    }
    return json(await writeMessage(db, userId, body));
  });
}
