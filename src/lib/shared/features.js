/**
 * F21 feature flags: student sections the owner can turn off without a deploy.
 * Every flag is ON unless an admin turns it off. Admin, organizer, judge and
 * faculty areas are never covered by a flag.
 */
export const FEATURES = [
  { key: "hackathons", label: "Hackathons", pages: ["/hackathons"], apis: ["/api/hackathons"] },
  { key: "teams", label: "Teams (Find a Team)", pages: ["/teams"], apis: ["/api/teams"] },
  { key: "events", label: "Events", pages: ["/events"], apis: ["/api/events"] },
  { key: "messages", label: "Messages", pages: ["/messages"], apis: ["/api/messages"] },
  { key: "quizzes", label: "Daily Quizzes", pages: ["/quizzes"], apis: ["/api/quizzes"] },
  { key: "dsa", label: "Company DSA", pages: ["/dsa"], apis: ["/api/dsa"] },
  { key: "learning", label: "Personalized Learning + Question Practice", pages: ["/learning", "/practice"], apis: ["/api/learning"] },
  { key: "rankings", label: "Rankings", pages: ["/rankings"], apis: [] },
  { key: "rewards", label: "Rewards", pages: ["/rewards"], apis: [] },
  { key: "opportunities", label: "Opportunities", pages: ["/opportunities"], apis: ["/api/opportunities"] },
  { key: "skills", label: "My Skills (skill mastery)", pages: ["/skills"], apis: [] },
  { key: "interview", label: "Interview Practice", pages: ["/interview"], apis: ["/api/interview"] },
  { key: "plan", label: "Study Plan (daily roadmap)", pages: ["/plan"], apis: ["/api/plan"] },
  { key: "revision", label: "Revision (due reviews)", pages: ["/revision"], apis: ["/api/revision"] },
];

export const FEATURE_KEYS = FEATURES.map((f) => f.key);

const under = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/** Flag key that owns a student page path, or null. */
export function featureForPage(pathname) {
  return FEATURES.find((f) => f.pages.some((p) => under(pathname, p)))?.key ?? null;
}

/** Flag key that owns a student API path, or null. */
export function featureForApi(pathname) {
  return FEATURES.find((f) => f.apis.some((p) => under(pathname, p)))?.key ?? null;
}

/** All flags on. */
export const DEFAULT_FLAGS = Object.fromEntries(FEATURE_KEYS.map((k) => [k, true]));
