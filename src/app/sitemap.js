import { siteUrl, PUBLIC_ROUTES } from "@/lib/shared/site";

// Published hackathon/event detail pages are added here when F05/F07 ship.
export const revalidate = 3600;

// Only dates we really know: the legal pages show theirs. A made-up lastmod teaches crawlers to ignore it.
const LAST_MODIFIED = { "/terms": "2026-12-01", "/privacy": "2026-12-01" };

export default async function sitemap() {
  const url = siteUrl();
  return PUBLIC_ROUTES.map((path) => ({
    url: `${url}${path === "/" ? "" : path}`,
    ...(LAST_MODIFIED[path] ? { lastModified: LAST_MODIFIED[path] } : {}),
  }));
}
