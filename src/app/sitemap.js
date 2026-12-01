import { siteUrl, PUBLIC_ROUTES } from "@/lib/shared/site";

// Published hackathon/event detail pages are added here when F05/F07 ship.
export const revalidate = 3600;

export default async function sitemap() {
  const url = siteUrl();
  const now = new Date();
  return PUBLIC_ROUTES.map((path) => ({
    url: `${url}${path === "/" ? "" : path}`,
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "daily",
    priority: path === "/" ? 1 : 0.8,
  }));
}
