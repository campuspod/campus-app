import "server-only";
import { NextResponse } from "next/server";
import { isReady, SERVICE_MESSAGES } from "./readiness";

const NO_STORE = { "Cache-Control": "private, no-store" };

export function json(body, status = 200, headers = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

export function apiError(status, code, message, extra = {}) {
  return json({ error: { code, message, ...extra } }, status);
}

/** 503 with the missing service named, or null when every service is ready. */
export function requireServices(...services) {
  for (const service of services) {
    if (!isReady(service)) {
      return apiError(503, "service_unavailable", SERVICE_MESSAGES[service], { service });
    }
  }
  return null;
}

/** CSRF defence for cookie-authenticated writes: Origin (or Referer) must match Host. */
export function assertSameOrigin(request) {
  const origin = request.headers.get("origin") || request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || !host) return apiError(403, "bad_origin", "Request origin could not be verified.");
  try {
    if (new URL(origin).host !== host) return apiError(403, "bad_origin", "Cross-site request blocked.");
  } catch {
    return apiError(403, "bad_origin", "Request origin could not be verified.");
  }
  return null;
}

/**
 * Parse a JSON body against a zod schema.
 * @returns {Promise<{data:any, error:null} | {data:null, error:Response}>}
 */
export async function parseBody(request, schema) {
  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) {
    return { data: null, error: apiError(415, "unsupported_media_type", "Send JSON.") };
  }
  let raw;
  try {
    raw = await request.json();
  } catch {
    return { data: null, error: apiError(400, "invalid_json", "Malformed request body.") };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_";
      if (!fields[key]) fields[key] = issue.message;
    }
    return { data: null, error: apiError(400, "validation_failed", "Check the highlighted fields.", { fields }) };
  }
  return { data: result.data, error: null };
}

export function clientIp(request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
