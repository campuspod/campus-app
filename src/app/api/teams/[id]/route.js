import { getMongoClient } from "@/lib/server/db";
import { memberPost } from "@/lib/server/member";
import { teamActionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { json } from "@/lib/server/http";
import {
  decideRequest,
  leaveTeam,
  removeMember,
  requestToJoin,
  setTeamStatus,
  updateTeam,
  withdrawJoinRequest,
} from "@/lib/server/teams";

export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, teamActionSchema, async ({ db, body, userId }) => {
    switch (body.action) {
      case "update":
        await updateTeam(db, userId, id, body.version, body.values);
        return json({ ok: true, next: `/teams/${id}` });
      case "close":
      case "reopen":
        await setTeamStatus(db, userId, id, body.action);
        return json({ ok: true });
      case "request": {
        const limit = await rateLimit(db, `team-request:user:${userId}`, { max: 30, windowSec: 3600 });
        if (limit.limited) return rateLimited(limit.retryAfter);
        await requestToJoin(db, userId, id, { roleId: body.roleId, message: body.message });
        return json({ ok: true }, 201);
      }
      case "withdraw":
        await withdrawJoinRequest(db, userId, id);
        return json({ ok: true });
      case "accept":
      case "decline":
        return json({ result: await decideRequest(getMongoClient(), db, userId, id, body.requestId, body.action === "accept") });
      case "remove":
        await removeMember(db, userId, id, body.userId);
        return json({ ok: true });
      case "leave":
        await leaveTeam(db, userId, id);
        return json({ ok: true, next: "/teams?tab=mine" });
      default:
        return json({ error: { code: "validation_failed", message: "Unknown action." } }, 400);
    }
  });
}
