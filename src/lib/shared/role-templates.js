/**
 * Role templates used when no job description is pasted (F15). Product
 * configuration: what entry-level roles commonly require. Internship templates
 * expect less depth (some "required" become "preferred").
 */
const T = (required, preferred) => ({ required, preferred });

export const ROLE_TEMPLATES = [
  {
    key: "backend-developer",
    label: "Backend Developer",
    aliases: ["backend developer", "backend engineer", "back-end developer", "server-side developer", "api developer"],
    job: T(["rest", "sql", "auth", "testing", "git", "data-structures", "nodejs"], ["docker", "nosql", "system-design", "cloud", "ci-cd", "hashing"]),
    internship: T(["rest", "sql", "git", "data-structures"], ["nodejs", "auth", "testing", "docker", "nosql"]),
    why: { rest: "Backend roles build and maintain HTTP APIs.", sql: "Most backends store data in relational databases.", auth: "APIs must authenticate users and authorize access.", testing: "Teams expect tested endpoints before release.", "data-structures": "Backend interviews test core data structures.", hashing: "Hashing underpins caches, indexes and lookups." },
  },
  {
    key: "frontend-developer",
    label: "Frontend Developer",
    aliases: ["frontend developer", "front-end developer", "frontend engineer", "ui developer", "web developer"],
    job: T(["javascript", "html", "css", "react", "git", "rest"], ["typescript", "testing", "nextjs", "design-systems", "web-security"]),
    internship: T(["javascript", "html", "css", "git"], ["react", "rest", "typescript", "testing"]),
    why: { javascript: "Frontend work is written in JavaScript.", react: "React is the most common UI library in job posts.", rest: "Frontends consume APIs.", "design-systems": "Accessible, consistent UI is expected." },
  },
  {
    key: "full-stack-developer",
    label: "Full Stack Developer",
    aliases: ["full stack developer", "fullstack developer", "full-stack developer", "full stack engineer", "mern developer"],
    job: T(["javascript", "react", "nodejs", "rest", "sql", "git", "auth"], ["typescript", "nosql", "docker", "testing", "cloud", "data-structures"]),
    internship: T(["javascript", "react", "nodejs", "git"], ["rest", "sql", "nosql", "testing"]),
    why: {},
  },
  {
    key: "software-engineer",
    label: "Software Engineer",
    aliases: ["software engineer", "software developer", "sde", "sde 1", "sde-1", "programmer", "graduate engineer trainee"],
    job: T(["data-structures", "algorithms", "oop", "git", "complexity"], ["system-design", "sql", "testing", "dbms", "os", "networking"]),
    internship: T(["data-structures", "algorithms", "oop"], ["git", "sql", "complexity", "dbms"]),
    why: { "data-structures": "SDE interviews are built around data structures.", algorithms: "Problem-solving rounds test algorithms.", complexity: "You'll be asked to analyse time and space complexity." },
  },
  {
    key: "data-analyst",
    label: "Data Analyst",
    aliases: ["data analyst", "business analyst", "analytics intern", "bi analyst", "mis analyst"],
    job: T(["sql", "excel", "statistics", "data-visualization", "python"], ["pandas", "data-cleaning", "sql-joins", "communication"]),
    internship: T(["sql", "excel", "data-visualization"], ["python", "statistics", "pandas", "sql-joins"]),
    why: { sql: "Analysts query data with SQL every day.", "sql-joins": "Combining tables with joins is core analyst work.", statistics: "Insights need statistically sound reasoning.", "data-visualization": "Results are shared as dashboards and charts." },
  },
  {
    key: "data-scientist",
    label: "Data Scientist",
    aliases: ["data scientist", "data science intern"],
    job: T(["python", "statistics", "machine-learning", "sql", "pandas"], ["deep-learning", "data-visualization", "data-cleaning", "nlp"]),
    internship: T(["python", "statistics", "pandas"], ["machine-learning", "sql", "data-visualization"]),
    why: {},
  },
  {
    key: "ml-engineer",
    label: "Machine Learning Engineer",
    aliases: ["machine learning engineer", "ml engineer", "ai engineer", "ai/ml engineer", "deep learning engineer"],
    job: T(["python", "machine-learning", "deep-learning", "data-structures", "git"], ["nlp", "docker", "cloud", "statistics", "system-design"]),
    internship: T(["python", "machine-learning"], ["deep-learning", "statistics", "git", "pandas"]),
    why: {},
  },
  {
    key: "android-developer",
    label: "Android Developer",
    aliases: ["android developer", "android engineer", "mobile developer", "app developer"],
    job: T(["kotlin", "android", "rest", "git", "oop"], ["java", "testing", "flutter", "nosql"]),
    internship: T(["android", "kotlin", "git"], ["java", "rest", "oop"]),
    why: {},
  },
  {
    key: "devops-engineer",
    label: "DevOps Engineer",
    aliases: ["devops engineer", "site reliability engineer", "sre", "cloud engineer", "platform engineer"],
    job: T(["linux", "docker", "ci-cd", "cloud", "git"], ["kubernetes", "terraform", "monitoring", "networking", "python"]),
    internship: T(["linux", "git", "docker"], ["cloud", "ci-cd", "python"]),
    why: {},
  },
  {
    key: "ui-ux-designer",
    label: "UI/UX Designer",
    aliases: ["ui/ux designer", "ux designer", "ui designer", "product designer", "ui ux designer"],
    job: T(["figma", "wireframing", "ux-research", "design-systems"], ["html", "css", "communication"]),
    internship: T(["figma", "wireframing"], ["ux-research", "design-systems"]),
    why: {},
  },
  {
    key: "qa-engineer",
    label: "QA / Test Engineer",
    aliases: ["qa engineer", "test engineer", "sdet", "quality assurance", "qa tester", "software tester"],
    job: T(["manual-testing", "automation-testing", "sql", "git"], ["testing", "ci-cd", "python", "javascript"]),
    internship: T(["manual-testing", "testing"], ["automation-testing", "sql"]),
    why: {},
  },
];

/** Match free-text role to a template (case-insensitive alias match). */
export function findTemplate(role) {
  const r = String(role || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!r) return null;
  return ROLE_TEMPLATES.find((t) => t.label.toLowerCase() === r || t.aliases.includes(r)) || ROLE_TEMPLATES.find((t) => t.aliases.some((a) => r.includes(a))) || null;
}

export const ROLE_SUGGESTIONS = ROLE_TEMPLATES.map((t) => t.label);
