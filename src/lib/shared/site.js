/** Static, non-business site constants. The visible wordmark is overridable via the CMS brand setting. */
export const DEFAULT_BRAND = Object.freeze({
  wordmark: "Campus Pod",
  tagline: "Find your people. Build something together.",
});

export const SITE_DESCRIPTION =
  "Meet teammates, enter hackathons and campus events, practise daily quizzes and company DSA problems, and share what you build with verified college students.";

/** Official profiles: footer links and the organization's `sameAs` (F36). */
export const SOCIAL_LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/campuspod" },
  { label: "YouTube", href: "https://www.youtube.com/@CampusPod" },
  { label: "X", href: "https://x.com/campuspod_in" },
];

/** Absolute origin used for canonical URLs, sitemap and Open Graph. */
export function siteUrl() {
  const raw = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

/** Routes that are public and indexable. Keep in sync with sitemap.js. */
export const PUBLIC_ROUTES = ["/", "/explore", "/community", "/about", "/faq", "/terms", "/privacy"];

/** Route prefixes that require a signed-in session. */
export const PROTECTED_PREFIXES = [
  "/home",
  "/profile",
  "/connections",
  "/posts",
  "/search",
  "/students",
  "/learning",
  "/practice",
  "/teams",
  "/hackathons",
  "/events",
  "/quizzes",
  "/dsa",
  "/rankings",
  "/rewards",
  "/opportunities",
  "/skills",
  "/interview",
  "/plan",
  "/revision",
  "/notifications",
  "/messages",
  "/settings",
  "/organizer",
  "/judge",
  "/college",
  "/admin",
];
