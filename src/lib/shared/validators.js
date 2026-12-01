/** Isomorphic field rules. Server schemas (src/lib/server/schemas.js) mirror these. */

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function emailDomain(email) {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1);
}

/** Lowercase host without scheme, path, port or leading "www." / "@". */
export function normalizeDomain(value) {
  let v = String(value || "").trim().toLowerCase();
  v = v.replace(/^@/, "").replace(/^[a-z]+:\/\//, "").split(/[/?#:]/)[0];
  return v.replace(/^www\./, "").replace(/\.$/, "");
}

/** Personal email providers can never be a college domain. */
export const PUBLIC_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "ymail.com", "rocketmail.com",
  "outlook.com", "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com",
  "aol.com", "proton.me", "protonmail.com", "pm.me", "zoho.com", "zohomail.in", "yandex.com",
  "gmx.com", "mail.com", "rediffmail.com", "tutanota.com", "fastmail.com", "hey.com",
]);

export function isPublicEmailDomain(domain) {
  return PUBLIC_EMAIL_DOMAINS.has(normalizeDomain(domain));
}

const EMAIL_RE = /^[^\s@]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const DOMAIN_RE = /^(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export const rules = {
  email(v) {
    const e = normalizeEmail(v);
    if (!e) return "Enter your college email.";
    if (e.length > 254 || !EMAIL_RE.test(e)) return "Enter a valid email address.";
    return null;
  },
  password(v) {
    if (!v) return "Enter a password.";
    if (v.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
    if (v.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
    return null;
  },
  loginPassword(v) {
    return v ? null : "Enter your password.";
  },
  code(v) {
    return /^\d{6}$/.test(v || "") ? null : "Enter the 6-digit code.";
  },
  mobile(v) {
    if (!v) return null;
    return /^\+?[0-9][0-9\s-]{7,16}$/.test(v.trim()) ? null : "Enter a valid mobile number or leave it blank.";
  },
  collegeName(v) {
    const t = String(v || "").trim();
    if (t.length < 3) return "Enter the official college name.";
    if (t.length > 160) return "Keep the name under 160 characters.";
    return null;
  },
  website(v) {
    const t = String(v || "").trim();
    if (!t) return "Enter the college website.";
    try {
      const u = new URL(t);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      if (!DOMAIN_RE.test(u.hostname.toLowerCase())) throw new Error();
      return null;
    } catch {
      return "Enter a full URL, like https://www.college.edu";
    }
  },
  /** Required absolute https:// link to another site (F20 apply/source links). */
  externalLink(v) {
    const t = String(v || "").trim();
    if (!t) return "Add the full https:// link.";
    if (t.length > 500) return "Keep the link under 500 characters.";
    try {
      const u = new URL(t);
      if (u.protocol === "https:" && DOMAIN_RE.test(u.hostname.toLowerCase()) && !u.username && !u.password) return null;
    } catch {
      // fall through
    }
    return "Use a full https:// link.";
  },
  /** Optional link: a site path ("/explore") or an https URL. */
  link(v) {
    const t = String(v || "").trim();
    if (!t) return null;
    if (t.length > 500) return "Keep the link under 500 characters.";
    if (t.startsWith("/") && !t.startsWith("//") && !/\s|\\/.test(t)) return null;
    try {
      const u = new URL(t);
      if (u.protocol === "https:" && DOMAIN_RE.test(u.hostname.toLowerCase()) && !u.username && !u.password) return null;
    } catch {
      // fall through
    }
    return "Use a site path like /explore or a full https:// link.";
  },
  domain(v) {
    const d = normalizeDomain(v);
    if (!d) return "Enter your college email domain.";
    if (!DOMAIN_RE.test(d)) return "Enter a domain like college.edu";
    if (PUBLIC_EMAIL_DOMAINS.has(d)) return "Use the college's own email domain, not a personal email provider.";
    return null;
  },
};
