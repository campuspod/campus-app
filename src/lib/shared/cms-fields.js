/**
 * Editable site content. Defaults are the shipped interface copy (not business
 * data); a published CMS value overrides each field.
 */
export const CMS_SECTIONS = {
  brand: {
    title: "Brand",
    description: "Shown in the header, footer, page titles and search results.",
    fields: [
      { name: "wordmark", label: "Site name", max: 40, min: 2, default: "Campus Pod" },
      { name: "tagline", label: "Tagline", max: 120, min: 4, default: "Find your people. Build something together." },
    ],
  },
  landing: {
    title: "Landing page",
    description: "Copy on the public home page. Leaderboard and photos aren't edited here.",
    fields: [
      { name: "heroLine1", label: "Headline line 1", max: 40, min: 2, default: "Build. Compete." },
      { name: "heroLine2", label: "Headline line 2", max: 40, min: 2, default: "Learn." },
      { name: "heroAccent", label: "Headline accent (orange)", max: 30, min: 2, default: "Grow Together." },
      { name: "heroLead", label: "Intro sentence", max: 160, min: 4, multiline: true, default: "A unified platform for students to participate in hackathons, attend events, practice DSA, find teammates, earn rewards, and build a standout profile." },
      { name: "howTitle", label: "How it works: lead", max: 120, min: 2, default: "Get started in minutes and make the most of your college journey." },
      { name: "practiceTitle", label: "Practice title", max: 60, min: 2, default: "Turn Practice into Real Progress." },
      { name: "practiceLead", label: "Practice text", max: 140, min: 2, default: "Daily quizzes and company-level DSA challenges to sharpen your skills and track your growth." },
    ],
  },
};

export const CMS_KEYS = Object.keys(CMS_SECTIONS);

export function defaultsFor(key) {
  return Object.fromEntries(CMS_SECTIONS[key].fields.map((f) => [f.name, f.default]));
}

/** Field-level checks shared by the form and the server schema. */
export function checkContentField(field, value) {
  const v = typeof value === "string" ? value.trim() : "";
  if (v.length < field.min) return `${field.label} needs at least ${field.min} characters.`;
  if (v.length > field.max) return `${field.label} must be ${field.max} characters or fewer.`;
  return null;
}

export const PLACEMENT_THEMES = ["burgundy", "peach"];
export const PLACEMENT_ARTS = ["cube", "arcs", "none"];
