/** Profile limits and checks shared by the setup form and the server schema. */
export const PROFILE_LIMITS = {
  name: [2, 80],
  program: [0, 80],
  city: [0, 60],
  about: [0, 500],
  skill: [1, 30],
  skills: 20,
  listItems: 10,
  itemTitle: [2, 100],
  itemDetail: [0, 240],
};

export const GRAD_YEAR_RANGE = [2000, new Date().getFullYear() + 8];

const HOSTS = {
  github: ["github.com", "www.github.com"],
  linkedin: ["linkedin.com", "www.linkedin.com", "in.linkedin.com"],
};

/**
 * Accept "github.com/user", "https://github.com/user" etc.; return a canonical
 * https URL or null. Empty input is allowed (returns "").
 */
export function normalizeSocial(kind, value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  if (!HOSTS[kind].includes(url.hostname.toLowerCase())) return null;
  const path = url.pathname.replace(/\/+$/, "");
  if (kind === "github" && !/^\/[A-Za-z0-9-]{1,39}(\/[A-Za-z0-9._-]{1,100})?$/.test(path)) return null;
  if (kind === "linkedin" && !/^\/(in|pub)\/[A-Za-z0-9\-_%]{2,100}$/.test(path)) return null;
  return `https://${kind === "github" ? "github.com" : "www.linkedin.com"}${path}`;
}

export const SOCIAL_HINT = {
  github: "Use your GitHub profile, like github.com/username.",
  linkedin: "Use your LinkedIn profile, like linkedin.com/in/username.",
};

export function cleanSkill(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

/** "Computer Science student · Class of 2027" (omits missing parts). */
export function profileHeadline(p) {
  const parts = [];
  if (p?.program) parts.push(`${p.program} student`);
  if (p?.gradYear) parts.push(`Class of ${p.gradYear}`);
  return parts.join(" · ");
}

export function initials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}
