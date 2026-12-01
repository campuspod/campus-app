import { revalidatePath, revalidateTag } from "next/cache";
import { adminPost } from "@/lib/server/admin";
import { contentActionSchema } from "@/lib/server/schemas";
import { discardDraft, publishSection, saveDraft } from "@/lib/server/cms";
import { contentTag } from "@/lib/server/settings";
import { apiError, json } from "@/lib/server/http";
import { CMS_KEYS } from "@/lib/shared/cms-fields";

export async function POST(request, { params }) {
  const { key } = await params;
  if (!CMS_KEYS.includes(key)) return apiError(404, "not_found", "Unknown content section.");
  return adminPost(request, contentActionSchema(key), async ({ db, client, body, actorId }) => {
    if (body.action === "save") return json(await saveDraft(db, { key, version: body.version, values: body.values, actorId }));
    if (body.action === "discard") return json(await discardDraft(db, { key, version: body.version, actorId }));
    const section = await publishSection(client, db, { key, version: body.version, values: body.values, actorId });
    revalidateTag(contentTag(key), { expire: 0 });
    revalidatePath("/", "layout");
    return json(section);
  });
}
