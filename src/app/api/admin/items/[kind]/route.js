import { adminPost } from "@/lib/server/admin";
import { itemCreateSchema } from "@/lib/server/schemas";
import { ITEM_KINDS, createItem } from "@/lib/server/content-items";
import { apiError, json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { kind } = await params;
  if (!ITEM_KINDS[kind]) return apiError(404, "not_found", "Unknown content type.");
  return adminPost(request, itemCreateSchema(kind), async ({ db, body, actorId }) =>
    json(await createItem(db, kind, { values: body.values, actorId }), 201),
  );
}
