import { getApiUser } from "@/lib/server/member";
import { getDb } from "@/lib/server/db";
import { apiError, requireServices } from "@/lib/server/http";
import { getDraft } from "@/lib/server/resume-builder";
import { resumePdf } from "@/lib/server/pdf";
import { featureOffResponse } from "@/lib/server/features";

// Owner-only download of the current draft as a text-selectable PDF. Never cached.
export async function GET(request, { params }) {
  const unavailable = requireServices("database", "auth", "learning");
  if (unavailable) return unavailable;
  const { user, error } = await getApiUser(request);
  if (error) return error;
  const { id } = await params;
  try {
    const off = await featureOffResponse(getDb(), new URL(request.url).pathname);
    if (off) return off;
    const draft = await getDraft(getDb(), user.id, id);
    if (!draft) return apiError(404, "not_found", "This draft doesn't exist.");
    const pdf = resumePdf(draft.content);
    const name = (draft.content.contact.name || "resume").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "resume";
    return new Response(pdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}-resume.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error("[api] resume pdf failed");
    return apiError(500, "server_error", "Couldn't build the PDF. Please try again.");
  }
}
