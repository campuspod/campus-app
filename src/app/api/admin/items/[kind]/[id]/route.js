import { adminPost } from "@/lib/server/admin";
import { itemActionSchema } from "@/lib/server/schemas";
import { ITEM_KINDS, transitionItem, updateDraft } from "@/lib/server/content-items";
import { apiError, json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { kind, id } = await params;
  if (!ITEM_KINDS[kind]) return apiError(404, "not_found", "Unknown content type.");
  return adminPost(request, itemActionSchema(kind), async ({ db, client, body, actorId }) => {
    if (body.action === "update") {
      return json(await updateDraft(db, kind, { id, version: body.version, values: body.values, actorId }));
    }
    return json(await transitionItem(client, db, kind, { id, version: body.version, action: body.action, actorId }));
  });
}
