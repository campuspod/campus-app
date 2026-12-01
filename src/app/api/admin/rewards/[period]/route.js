import { adminPost } from "@/lib/server/admin";
import { rewardActionSchema } from "@/lib/server/schemas";
import { publishStandings } from "@/lib/server/rankings";
import { awardWinner, publishReward, saveReward } from "@/lib/server/rewards";
import { apiError, json } from "@/lib/server/http";
import { isPeriod } from "@/lib/shared/periods";

export async function POST(request, { params }) {
  const { period } = await params;
  if (!isPeriod(period)) return apiError(404, "not_found", "Unknown month.");
  return adminPost(request, rewardActionSchema, async ({ db, client, body, actorId }) => {
    switch (body.action) {
      case "save":
        await saveReward(db, period, body.values);
        return json({ ok: true });
      case "publish":
        await publishReward(db, period);
        return json({ ok: true });
      case "publishStandings":
        return json(await publishStandings(client, db, actorId, period));
      case "award":
        return json(await awardWinner(db, actorId, period, body.userId));
      default:
        return apiError(400, "validation_failed", "Unknown action.");
    }
  });
}
