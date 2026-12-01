import { adminPost } from "@/lib/server/admin";
import { moderationSchema } from "@/lib/server/schemas";
import { moderate } from "@/lib/server/posts";
import { json } from "@/lib/server/http";

export async function POST(request, { params }) {
  const { postId } = await params;
  return adminPost(request, moderationSchema, async ({ db, client, body, actorId }) =>
    json({ result: await moderate(client, db, { id: actorId }, postId, body.action) }),
  );
}
