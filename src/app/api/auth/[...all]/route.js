import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/server/auth";
import { apiError, requireServices } from "@/lib/server/http";

// Only session reads and sign-out are exposed directly. Sign-up, sign-in and password
// flows go through /api/account/* so the domain and email-code checks can't be skipped.
// Everything else (update-user, change-email, delete-user, sign-up/email, …) is 404,
// so members can't set their own image, name or other fields through Better Auth.
export const ALLOWED_AUTH_PATHS = new Set(["/api/auth/get-session", "/api/auth/sign-out"]);

async function handle(request, method) {
  // Allowlist first, so blocked endpoints answer 404 whether or not auth is configured.
  if (!ALLOWED_AUTH_PATHS.has(new URL(request.url).pathname)) return apiError(404, "not_found", "Not found.");
  const unavailable = requireServices("auth");
  if (unavailable) return unavailable;
  return toNextJsHandler(getAuth())[method](request);
}

export const GET = (request) => handle(request, "GET");
export const POST = (request) => handle(request, "POST");
