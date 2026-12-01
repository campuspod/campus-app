import { getMongoClient } from "@/lib/server/db";
import { memberPost } from "@/lib/server/member";
import { organizerActionSchema } from "@/lib/server/schemas";
import { json } from "@/lib/server/http";
import {
  assignJudge,
  decideRegistration,
  moveRound,
  publishResults,
  removeJudge,
  setHackathonStatus,
  updateHackathon,
} from "@/lib/server/hackathons";

// Every action re-checks that the session user organizes this hackathon (or is an admin).
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, organizerActionSchema, async ({ db, body, user }) => {
    const client = getMongoClient();
    switch (body.action) {
      case "update":
        await updateHackathon(db, user, id, body.version, body.values);
        return json({ ok: true, next: `/organizer/${id}` });
      case "publish":
      case "archive":
        await setHackathonStatus(db, user, id, body.action);
        return json({ ok: true });
      case "round":
        await moveRound(db, user, id, body.roundId, body.to);
        return json({ ok: true });
      case "publishResults":
        await publishResults(client, db, user, id, body.roundId);
        return json({ ok: true });
      case "approve":
      case "reject":
        return json({ result: await decideRegistration(client, db, user, id, body.registrationId, body.action === "approve") });
      case "addJudge":
        await assignJudge(db, user, id, body.email);
        return json({ ok: true });
      case "removeJudge":
        await removeJudge(db, user, id, body.userId);
        return json({ ok: true });
      default:
        return json({ error: { code: "validation_failed", message: "Unknown action." } }, 400);
    }
  });
}
