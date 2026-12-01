import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, getMongoClient } from "./db";
import { isReady } from "./readiness";
import { siteUrl } from "@/lib/shared/site";

const SEVEN_DAYS = 60 * 60 * 24 * 7;

/**
 * Lazily-built Better Auth instance. Returns null until MONGODB_URI and
 * BETTER_AUTH_SECRET are configured, so the app builds and runs without them.
 */
export function getAuth() {
  if (!isReady("auth")) return null;
  if (!globalThis.__campuslabAuth) {
    globalThis.__campuslabAuth = betterAuth({
      appName: "Campus Pod",
      baseURL: siteUrl(),
      secret: process.env.BETTER_AUTH_SECRET,
      database: mongodbAdapter(getDb(), { client: getMongoClient() }),
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 10,
        maxPasswordLength: 128,
        autoSignIn: true,
      },
      user: {
        additionalFields: {
          collegeId: { type: "string", required: false, input: false },
          roles: { type: "string[]", required: false, input: false },
          mobile: { type: "string", required: false, input: false },
          // Set only by a platform admin (F13); never accepted from user input.
          facultyCollegeId: { type: "string", required: false, input: false },
        },
      },
      session: { expiresIn: SEVEN_DAYS, updateAge: 60 * 60 * 24 },
      rateLimit: { enabled: true, storage: "database", window: 60, max: 60 },
      advanced: { useSecureCookies: process.env.NODE_ENV === "production" },
      plugins: [nextCookies()],
    });
  }
  return globalThis.__campuslabAuth;
}

/** Current session ({session, user}) or null. Never throws. */
export async function getSession() {
  // Read request headers first so callers are always rendered per request,
  // even before auth is configured (never prerender a session decision).
  const requestHeaders = await headers();
  const auth = getAuth();
  if (!auth) return null;
  try {
    return await auth.api.getSession({ headers: requestHeaders });
  } catch {
    return null;
  }
}

/** For server pages: redirect to /login when signed out. */
export async function requireUser(nextPath = "/home") {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return session.user;
}

export function hasRole(user, ...roles) {
  return Array.isArray(user?.roles) && roles.some((r) => user.roles.includes(r));
}
