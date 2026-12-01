import { memberPost } from "@/lib/server/member";
import { postActionSchema } from "@/lib/server/schemas";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { addComment, deleteComment, deletePost, reportPost, toggleLike, votePoll } from "@/lib/server/posts";
import { json } from "@/lib/server/http";

const LIMITS = { comment: { max: 60, windowSec: 3600 }, report: { max: 20, windowSec: 86400 }, like: { max: 300, windowSec: 3600 }, vote: { max: 120, windowSec: 3600 }, unlike: { max: 300, windowSec: 3600 } };

// Every action re-checks that the viewer can see the post.
export async function POST(request, { params }) {
  const { id } = await params;
  return memberPost(request, postActionSchema, async ({ db, body, user, userId }) => {
    const rule = LIMITS[body.action];
    if (rule) {
      const limit = await rateLimit(db, `post-${body.action}:user:${userId}`, rule);
      if (limit.limited) return rateLimited(limit.retryAfter);
    }
    switch (body.action) {
      case "like":
      case "unlike":
        return json(await toggleLike(db, user, id, body.action === "like"));
      case "vote":
        return json(await votePoll(db, user, id, body.optionId));
      case "comment":
        return json({ id: await addComment(db, user, id, body.text) }, 201);
      case "deleteComment":
        await deleteComment(db, user, id, body.commentId);
        return json({ ok: true });
      case "delete":
        await deletePost(db, user, id);
        return json({ ok: true });
      case "report":
        await reportPost(db, user, id, body.reason, body.note);
        return json({ ok: true }, 201);
      default:
        return json({ error: { code: "validation_failed", message: "Unknown action." } }, 400);
    }
  });
}
