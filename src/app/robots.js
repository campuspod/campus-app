import { siteUrl, PROTECTED_PREFIXES } from "@/lib/shared/site";

export default function robots() {
  const url = siteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/setup/", "/code-runner", "/runtimes/", "/login", "/register", "/forgot-password", ...PROTECTED_PREFIXES.map((p) => `${p}`)],
      },
    ],
    sitemap: `${url}/sitemap.xml`,
    host: url,
  };
}
