/**
 * Skill taxonomy used by Personalized Learning (F15): normalizes skill names
 * from résumés, job descriptions, role templates and practice content tags.
 * kind: "knowledge" (concepts → concept quizzes), "applied" (tools/practice →
 * scenario quizzes), "dsa" (algorithms → DSA problems + concept quizzes).
 * This is product configuration, not user data.
 */
export const SKILLS = [
  // Languages
  { key: "javascript", label: "JavaScript", kind: "applied", syn: ["javascript", "js", "es6", "ecmascript"] },
  { key: "typescript", label: "TypeScript", kind: "applied", syn: ["typescript"] },
  { key: "python", label: "Python", kind: "applied", syn: ["python"] },
  { key: "java", label: "Java", kind: "applied", syn: ["java"] },
  { key: "cpp", label: "C++", kind: "applied", syn: ["c++", "cpp"] },
  { key: "c", label: "C", kind: "applied", syn: ["c programming", "c language", "ansi c"] },
  { key: "csharp", label: "C#", kind: "applied", syn: ["c#", "csharp", ".net", "dotnet"] },
  { key: "go", label: "Go", kind: "applied", syn: ["golang", "go language"] },
  { key: "kotlin", label: "Kotlin", kind: "applied", syn: ["kotlin"] },
  { key: "swift", label: "Swift", kind: "applied", syn: ["swift"] },
  { key: "r", label: "R", kind: "applied", syn: ["r programming", "r language", "rstudio"] },
  // Web
  { key: "html", label: "HTML", kind: "applied", syn: ["html", "html5"] },
  { key: "css", label: "CSS", kind: "applied", syn: ["css", "css3", "sass", "scss", "tailwind"] },
  { key: "react", label: "React", kind: "applied", syn: ["react", "react.js", "reactjs"] },
  { key: "nextjs", label: "Next.js", kind: "applied", syn: ["next.js", "nextjs"] },
  { key: "angular", label: "Angular", kind: "applied", syn: ["angular"] },
  { key: "vue", label: "Vue", kind: "applied", syn: ["vue", "vue.js", "vuejs"] },
  { key: "nodejs", label: "Node.js", kind: "applied", syn: ["node.js", "nodejs"] },
  { key: "express", label: "Express", kind: "applied", syn: ["express", "express.js", "expressjs"] },
  { key: "django", label: "Django", kind: "applied", syn: ["django"] },
  { key: "flask", label: "Flask", kind: "applied", syn: ["flask"] },
  { key: "fastapi", label: "FastAPI", kind: "applied", syn: ["fastapi"] },
  { key: "spring", label: "Spring Boot", kind: "applied", syn: ["spring boot", "spring"] },
  { key: "rest", label: "REST APIs", kind: "applied", syn: ["rest", "rest api", "restful", "rest apis", "api", "apis", "endpoints"] },
  { key: "graphql", label: "GraphQL", kind: "applied", syn: ["graphql"] },
  { key: "auth", label: "Authentication & authorization", kind: "knowledge", syn: ["authentication", "authorization", "oauth", "jwt", "sso"] },
  { key: "web-security", label: "Web security", kind: "knowledge", syn: ["owasp", "xss", "csrf", "sql injection", "web security"] },
  { key: "testing", label: "Testing", kind: "applied", syn: ["unit test", "unit tests", "unit testing", "jest", "pytest", "junit", "vitest", "testing", "test cases", "tdd"] },
  // Data
  { key: "sql", label: "SQL", kind: "applied", syn: ["sql", "mysql", "postgresql", "postgres", "sqlite", "oracle sql"] },
  { key: "sql-joins", label: "SQL joins", kind: "knowledge", syn: ["joins", "sql joins", "inner join", "left join"] },
  { key: "nosql", label: "NoSQL databases", kind: "applied", syn: ["mongodb", "nosql", "redis", "cassandra", "dynamodb", "firebase"] },
  { key: "database-design", label: "Database design", kind: "knowledge", syn: ["database design", "schema design", "normalization", "indexing", "er diagram"] },
  { key: "excel", label: "Excel", kind: "applied", syn: ["excel", "spreadsheets", "vlookup", "pivot table", "pivot tables"] },
  { key: "data-visualization", label: "Data visualization", kind: "applied", syn: ["tableau", "power bi", "powerbi", "data visualization", "dashboards", "dashboard", "matplotlib", "seaborn"] },
  { key: "statistics", label: "Statistics", kind: "knowledge", syn: ["statistics", "statistical", "hypothesis testing", "regression", "probability", "a/b testing"] },
  { key: "pandas", label: "pandas", kind: "applied", syn: ["pandas", "numpy", "dataframes"] },
  { key: "machine-learning", label: "Machine learning", kind: "knowledge", syn: ["machine learning", "ml", "scikit-learn", "sklearn", "classification", "supervised learning"] },
  { key: "deep-learning", label: "Deep learning", kind: "knowledge", syn: ["deep learning", "neural network", "neural networks", "tensorflow", "pytorch", "keras", "cnn", "rnn", "transformers"] },
  { key: "nlp", label: "NLP", kind: "knowledge", syn: ["nlp", "natural language processing", "llm", "llms"] },
  { key: "data-cleaning", label: "Data cleaning", kind: "applied", syn: ["data cleaning", "data wrangling", "etl", "data preprocessing"] },
  // DSA
  { key: "data-structures", label: "Data structures", kind: "dsa", syn: ["data structures", "dsa"] },
  { key: "algorithms", label: "Algorithms", kind: "dsa", syn: ["algorithms", "algorithm", "problem solving", "competitive programming", "leetcode", "codeforces", "codechef"] },
  { key: "arrays", label: "Arrays & strings", kind: "dsa", syn: ["arrays", "array", "strings", "two pointers", "sliding window"] },
  { key: "hashing", label: "Hashing", kind: "dsa", syn: ["hashing", "hash map", "hashmap", "hash table", "hash tables"] },
  { key: "trees", label: "Trees & graphs", kind: "dsa", syn: ["trees", "binary tree", "bst", "graphs", "graph", "bfs", "dfs"] },
  { key: "dynamic-programming", label: "Dynamic programming", kind: "dsa", syn: ["dynamic programming", "dp", "memoization"] },
  { key: "sorting-searching", label: "Sorting & searching", kind: "dsa", syn: ["sorting", "binary search", "searching"] },
  { key: "complexity", label: "Time & space complexity", kind: "knowledge", syn: ["big o", "big-o", "time complexity", "space complexity", "complexity analysis"] },
  // CS fundamentals
  { key: "oop", label: "Object-oriented programming", kind: "knowledge", syn: ["oop", "oops", "object oriented", "object-oriented"] },
  { key: "dbms", label: "DBMS concepts", kind: "knowledge", syn: ["dbms", "transactions", "acid"] },
  { key: "os", label: "Operating systems", kind: "knowledge", syn: ["operating systems", "operating system", "process scheduling", "threads", "concurrency"] },
  { key: "networking", label: "Computer networks", kind: "knowledge", syn: ["computer networks", "networking", "tcp/ip", "http", "dns"] },
  { key: "system-design", label: "System design", kind: "knowledge", syn: ["system design", "scalability", "microservices", "distributed systems", "caching", "load balancing"] },
  // Tools / infra
  { key: "git", label: "Git", kind: "applied", syn: ["git", "github", "gitlab", "version control"] },
  { key: "linux", label: "Linux", kind: "applied", syn: ["linux", "bash", "shell scripting", "unix"] },
  { key: "docker", label: "Docker", kind: "applied", syn: ["docker", "containers", "containerization"] },
  { key: "kubernetes", label: "Kubernetes", kind: "applied", syn: ["kubernetes", "k8s"] },
  { key: "cloud", label: "Cloud (AWS/GCP/Azure)", kind: "applied", syn: ["aws", "gcp", "azure", "cloud", "ec2", "s3", "lambda"] },
  { key: "ci-cd", label: "CI/CD", kind: "applied", syn: ["ci/cd", "ci cd", "github actions", "jenkins", "continuous integration"] },
  { key: "monitoring", label: "Monitoring & logging", kind: "applied", syn: ["monitoring", "logging", "prometheus", "grafana", "observability"] },
  { key: "terraform", label: "Infrastructure as code", kind: "applied", syn: ["terraform", "infrastructure as code", "ansible"] },
  // Mobile / design / QA
  { key: "android", label: "Android", kind: "applied", syn: ["android", "android studio", "jetpack compose"] },
  { key: "flutter", label: "Flutter", kind: "applied", syn: ["flutter", "dart"] },
  { key: "react-native", label: "React Native", kind: "applied", syn: ["react native"] },
  { key: "figma", label: "Figma", kind: "applied", syn: ["figma", "adobe xd", "sketch"] },
  { key: "ux-research", label: "User research", kind: "knowledge", syn: ["user research", "usability testing", "user interviews", "personas"] },
  { key: "wireframing", label: "Wireframing & prototyping", kind: "applied", syn: ["wireframe", "wireframes", "wireframing", "prototype", "prototyping"] },
  { key: "design-systems", label: "Design systems", kind: "knowledge", syn: ["design system", "design systems", "typography", "accessibility", "wcag"] },
  { key: "automation-testing", label: "Test automation", kind: "applied", syn: ["selenium", "cypress", "playwright", "test automation", "automation testing"] },
  { key: "manual-testing", label: "Manual testing", kind: "knowledge", syn: ["manual testing", "test plans", "bug reports", "regression testing"] },
  // Soft-ish but practicable
  { key: "communication", label: "Communication", kind: "knowledge", syn: ["communication", "presentation", "public speaking", "technical writing"] },
];

const BY_KEY = new Map(SKILLS.map((s) => [s.key, s]));
export const skillByKey = (key) => BY_KEY.get(key) || null;

function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Word-boundary-ish regex that also works for "c++", "c#", ".net", "node.js". */
const patterns = SKILLS.map((s) => ({
  key: s.key,
  re: new RegExp(`(^|[^a-z0-9+#.])(${s.syn.map(escape).sort((a, b) => b.length - a.length).join("|")})(?=$|[^a-z0-9+#])`, "i"),
}));

/** All skill keys mentioned in a piece of text. */
export function skillsInText(text) {
  const t = ` ${String(text || "").toLowerCase()} `;
  return patterns.filter((p) => p.re.test(t)).map((p) => p.key);
}

/** Does this text mention the skill? */
export function mentions(text, key) {
  const p = patterns.find((x) => x.key === key);
  return p ? p.re.test(` ${String(text || "").toLowerCase()} `) : false;
}

/** Normalize a free-text tag/topic/skill name to a key (or null). */
export function normalizeSkill(name) {
  const keys = skillsInText(name);
  return keys[0] || null;
}

/** The exact term (synonym) that matched in this text, as written there, or null. */
export function termIn(text, key) {
  const p = patterns.find((x) => x.key === key);
  if (!p) return null;
  const src = ` ${String(text || "")} `;
  const m = p.re.exec(src.toLowerCase());
  if (!m) return null;
  const start = m.index + m[1].length;
  return src.slice(start, start + m[2].length);
}
