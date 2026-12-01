import { getSession } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ensureIndexes } from "@/lib/server/indexes";
import { apiError, assertSameOrigin, json, requireServices } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { rateLimited } from "@/lib/server/route";
import { saveResume } from "@/lib/server/learning";
import { featureOffResponse } from "@/lib/server/features";
import { resumeMaxBytes, ResumeFileError } from "@/lib/server/resume-text";

/**
 * Résumé upload (multipart, field "file"). Type is checked from the bytes, size
 * on the server. Only extracted text is stored (owner-only); the file is not kept.
 * Nothing about the file or its text is logged.
 */
export async function POST(request) {
  const bad = assertSameOrigin(request);
  if (bad) return bad;
  const unavailable = requireServices("database", "auth", "learning");
  if (unavailable) return unavailable;
  const session = await getSession();
  if (!session) return apiError(401, "unauthenticated", "Sign in to continue.");
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > resumeMaxBytes() + 64 * 1024) return apiError(413, "too_large", `Résumé files must be under ${Math.round(resumeMaxBytes() / 1048576)} MB.`);
  let form;
  try {
    form = await request.formData();
  } catch {
    return apiError(400, "invalid_upload", "Upload a single PDF or DOCX file.");
  }
  const file = form.get("file");
  if (!file || typeof file === "string") return apiError(400, "invalid_upload", "Choose a PDF or DOCX file to upload.");
  try {
    const db = getDb();
    const off = await featureOffResponse(db, new URL(request.url).pathname);
    if (off) return off;
    await ensureIndexes(db);
    const limit = await rateLimit(db, `resume-upload:user:${session.user.id}`, { max: 20, windowSec: 3600 });
    if (limit.limited) return rateLimited(limit.retryAfter);
    const bytes = Buffer.from(await file.arrayBuffer());
    return json(await saveResume(db, session.user.id, { fileName: file.name, bytes }), 201);
  } catch (err) {
    if (err instanceof ResumeFileError) return apiError(err.status, err.code, err.message);
    console.error("[api] resume upload failed:", err?.name || "Error");
    return apiError(500, "server_error", "Something went wrong while reading the file. Please try again.");
  }
}
