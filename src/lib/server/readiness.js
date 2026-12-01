import "server-only";
import { cloudinaryConfig } from "./cloudinary";

/**
 * Service readiness. Each service is independent: configuring MongoDB never
 * implies email, uploads or the code judge are available.
 * @typedef {"database"|"auth"|"email"|"uploads"|"images"|"judge"} ServiceName
 */

const checks = {
  database: () => Boolean(process.env.MONGODB_URI),
  auth: () => Boolean(process.env.MONGODB_URI && process.env.BETTER_AUTH_SECRET),
  email: () => Boolean(process.env.SMTP_URL && process.env.EMAIL_FROM),
  uploads: () =>
    Boolean(
      process.env.STORAGE_BUCKET &&
        process.env.STORAGE_ENDPOINT &&
        process.env.STORAGE_ACCESS_KEY &&
        process.env.STORAGE_SECRET_KEY,
    ),
  // Profile photos and photo posts (F18, Cloudinary). Independent of STORAGE_* file uploads.
  images: () => Boolean(cloudinaryConfig()),
  judge: () => Boolean(process.env.JUDGE_URL && process.env.JUDGE_TOKEN),
  // Only the built-in analyzer exists; any other value is treated as unavailable.
  learning: () => Boolean(process.env.MONGODB_URI) && (process.env.LEARNING_ANALYZER || "builtin").toLowerCase() === "builtin",
};

/** @param {ServiceName} name */
export function isReady(name) {
  return checks[name]();
}

export const SERVICE_MESSAGES = {
  database: "The platform database isn't connected yet, so nothing can be saved or loaded.",
  auth: "Sign-in isn't available yet because the platform database isn't connected.",
  email: "Email delivery isn't configured yet, so verification codes can't be sent.",
  uploads: "File uploads aren't configured yet.",
  images: "Photo uploads aren't configured yet.",
  judge: "The code runner isn't configured yet. You can still save drafts.",
  learning: "Résumé analysis isn't available: the database isn't connected or LEARNING_ANALYZER is set to an unsupported value.",
};
