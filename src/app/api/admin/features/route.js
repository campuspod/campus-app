import { adminPost } from "@/lib/server/admin";
import { featureToggleSchema } from "@/lib/server/schemas";
import { setFeature } from "@/lib/server/features";
import { json } from "@/lib/server/http";

/** F21: turn one student section on or off (versioned, audited). */
export async function POST(request) {
  return adminPost(request, featureToggleSchema, async ({ db, client, body, actorId }) =>
    json(await setFeature(client, db, { key: body.key, enabled: body.enabled, version: body.version, actorId })),
  );
}
