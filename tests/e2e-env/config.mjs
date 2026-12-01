// Shared E2E environment constants. Test-only values; never production.
export const DB_PORT = 27190;
export const DB_HEALTH_PORT = 27191;
export const APP_PORT = 3197;
// WebKit (Safari) drops `Secure` session cookies on plain http://localhost, so Safari-engine runs
// go through a local HTTPS proxy (self-signed, test-only): set E2E_HTTPS=1.
export const HTTPS = process.env.E2E_HTTPS === "1";
export const HTTPS_PORT = 3443;
export const BASE_URL = HTTPS ? `https://localhost:${HTTPS_PORT}` : `http://localhost:${APP_PORT}`;
export const MONGODB_URI = `mongodb://127.0.0.1:${DB_PORT}/?replicaSet=e2e`;
export const MONGODB_DB = "campuspod-e2e";
export const AUTH_SECRET = "e2e-only-better-auth-secret-not-used-anywhere-else-0123456789";
export const STATE_DIR = "tests/.e2e-state";
export const DIST_DIR = ".next-e2e";

/** Refuse anything that isn't the throwaway local replica set. */
export function assertIsolated(uri) {
  if (uri !== MONGODB_URI) throw new Error(`E2E refuses to run against ${uri ? "a non-isolated database" : "no database"}.`);
}

/** Env for `next start`: isolated DB, and every optional external service forced off. */
export function appEnv() {
  assertIsolated(MONGODB_URI);
  return {
    NEXT_DIST_DIR: DIST_DIR,
    MONGODB_URI,
    MONGODB_DB,
    BETTER_AUTH_SECRET: AUTH_SECRET,
    APP_URL: BASE_URL,
    NEXT_PUBLIC_APP_URL: BASE_URL,
    SMTP_URL: "",
    EMAIL_FROM: "",
    CLOUDINARY_URL: "",
    JUDGE_URL: "",
    JUDGE_TOKEN: "",
    STORAGE_BUCKET: "",
    NEXT_TELEMETRY_DISABLED: "1",
  };
}
