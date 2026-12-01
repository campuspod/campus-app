import { postRoute } from "@/lib/server/route";
import { oauthSchema } from "@/lib/server/schemas";
import { apiError } from "@/lib/server/http";

const PROVIDER_LABELS = {
  google: "Google",
  github: "GitHub",
};

function isProviderConfigured(provider) {
  if (provider === "google") return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  if (provider === "github") return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
  return false;
}

export const POST = postRoute({ schema: oauthSchema, services: ["auth"] }, async ({ body }) => {
  const label = PROVIDER_LABELS[body.provider];
  if (!isProviderConfigured(body.provider)) {
    return apiError(
      503,
      "service_unavailable",
      `${label} sign-in isn't configured yet. Please log in with your official college email.`,
      { service: `oauth_${body.provider}` },
    );
  }
  return apiError(
    503,
    "service_unavailable",
    `${label} sign-in requires college email verification. Please log in with your official college email.`,
    { service: `oauth_${body.provider}` },
  );
});
