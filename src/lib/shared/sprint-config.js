/**
 * 7-day Placement Sprint (F15 update) — product configuration, not user data.
 * Roles, curated practice tasks and the Day 7 deliverables are Campus Pod's own
 * written content, like the role templates and starter code.
 */

export const SPRINT_BUDGETS = [10, 20, 30];
export const SPRINT_DAYS = 7;
export const CONFIDENCE = [
  { value: 1, label: "Not yet" },
  { value: 2, label: "Getting there" },
  { value: 3, label: "Confident" },
];

export const SPRINT_ROLES = [
  {
    key: "java-backend-intern",
    label: "Java Backend Intern",
    template: { key: "backend-developer", label: "Backend Developer · Internship" },
    skills: [
      { key: "java", level: "required", why: "The role is Java-first: interviews start with core Java." },
      { key: "rest", level: "required", why: "Backend interns build and debug HTTP endpoints." },
      { key: "testing", level: "required", why: "Teams expect endpoints to ship with tests." },
      { key: "sql", level: "required", why: "Most backends read and write relational data." },
      { key: "data-structures", level: "required", why: "Backend interviews test core data structures." },
      { key: "oop", level: "preferred", why: "Java code is organised around classes and interfaces." },
      { key: "git", level: "preferred", why: "Every team reviews code through Git." },
    ],
    deliverable: "api-tests",
  },
  {
    key: "python-data-analyst-intern",
    label: "Python Data Analyst Intern",
    template: { key: "data-analyst", label: "Data Analyst · Internship" },
    skills: [
      { key: "python", level: "required", why: "Analysis work is scripted in Python." },
      { key: "pandas", level: "required", why: "pandas is the everyday tool for tabular data." },
      { key: "data-cleaning", level: "required", why: "Most analyst time goes into cleaning data." },
      { key: "sql", level: "required", why: "Analysts query data with SQL every day." },
      { key: "statistics", level: "required", why: "Findings need sound statistical reasoning." },
      { key: "data-visualization", level: "preferred", why: "Results are shared as charts and dashboards." },
      { key: "excel", level: "preferred", why: "Stakeholders still work in spreadsheets." },
    ],
    deliverable: "clean-dataset",
  },
];

export const roleByKey = (key) => SPRINT_ROLES.find((r) => r.key === key) || null;

/** Short written exercises, ~10 minutes, one per skill (plus a generic fallback). */
export const CURATED_TASKS = {
  java: {
    title: "Trace a Java method by hand",
    minutes: 10,
    steps: [
      "Write a method `int countVowels(String s)` without running it.",
      "Predict its output for \"Campus\", \"\" and null, then decide how null should be handled.",
      "Write one sentence on why you chose that null behaviour.",
    ],
    done: "You have the method, three predicted outputs and your null decision.",
  },
  rest: {
    title: "Design one REST endpoint",
    minutes: 10,
    steps: [
      "Pick a resource you know (students, events or books).",
      "Write the method + path to create one, the JSON body, and the success status code.",
      "List two invalid requests and the status code each should get (e.g. 400, 404, 409).",
    ],
    done: "One endpoint, a sample body, and two error cases with status codes.",
  },
  testing: {
    title: "Write test cases before code",
    minutes: 10,
    steps: [
      "Take a function `parseAge(String input)` that returns an age between 0 and 120.",
      "Write test names for: a valid age, a negative number, text instead of a number, an empty string, 121.",
      "Note the expected result or exception for each.",
    ],
    done: "Five named test cases with expected outcomes.",
  },
  sql: {
    title: "Write three SQL queries",
    minutes: 10,
    steps: [
      "Imagine tables `students(id, name, college_id)` and `colleges(id, name)`.",
      "Write: all students of one college; the number of students per college; colleges with no students.",
      "Say which query needs a LEFT JOIN and why.",
    ],
    done: "Three queries and one sentence about the LEFT JOIN.",
  },
  "data-structures": {
    title: "Pick the right data structure",
    minutes: 10,
    steps: [
      "For each task, choose a structure and its lookup cost: de-duplicate emails; undo the last edit; serve requests in arrival order; find a user by id.",
      "Write one line of reasoning for each choice.",
    ],
    done: "Four choices, each with its time complexity and a reason.",
  },
  oop: {
    title: "Model a small domain with classes",
    minutes: 10,
    steps: [
      "Sketch classes for a library: Book, Member and Loan.",
      "Give each class two fields and one method, and mark one field private with a getter.",
      "Note where an interface would help (for example, different fine rules).",
    ],
    done: "Three classes with fields, methods and one interface idea.",
  },
  git: {
    title: "Practise a clean Git history",
    minutes: 10,
    steps: [
      "In any repository, create a branch, make two small commits with clear messages, and view them with `git log --oneline`.",
      "Write down how you would undo the last commit without losing the change.",
    ],
    done: "A branch with two commits and your undo command.",
  },
  python: {
    title: "Read and summarise a list in Python",
    minutes: 10,
    steps: [
      "Write a function that takes a list of marks and returns the average, highest and lowest.",
      "Decide what it returns for an empty list.",
      "Test it on three small lists, including the empty one.",
    ],
    done: "A working function and its results for three inputs.",
  },
  pandas: {
    title: "Explore a table with pandas",
    minutes: 10,
    steps: [
      "Load any small CSV (or build a DataFrame of 6 rows by hand).",
      "Use `head()`, `info()` and `describe()`, then filter rows with one condition.",
      "Write two sentences on what you learned about the data.",
    ],
    done: "The commands you ran and two sentences about the data.",
  },
  "data-cleaning": {
    title: "Find three data problems",
    minutes: 10,
    steps: [
      "Look at a small dataset (any public CSV or one you make).",
      "Find one missing value, one wrong type or format, and one duplicate or outlier.",
      "Write how you would fix each and why.",
    ],
    done: "Three problems, each with a fix and a reason.",
  },
  statistics: {
    title: "Mean, median and a fair comparison",
    minutes: 10,
    steps: [
      "Take salaries: 3, 4, 4, 5, 40 (in lakhs). Work out the mean and median.",
      "Explain which one better describes a typical salary and why.",
      "Write one question you would ask before comparing two groups' averages.",
    ],
    done: "Mean, median, your choice and one comparison question.",
  },
  "data-visualization": {
    title: "Choose the right chart",
    minutes: 10,
    steps: [
      "For each question, pick a chart: sales by month; share of students by branch; marks vs. study hours; top 5 colleges by entries.",
      "Write one line on why, and one labelling rule you would follow.",
    ],
    done: "Four chart choices with reasons.",
  },
  excel: {
    title: "Summarise a sheet",
    minutes: 10,
    steps: [
      "In any spreadsheet, build a 10-row table of students, branch and marks.",
      "Make a pivot table of the average marks by branch, and add one conditional format.",
    ],
    done: "A pivot table and one formatting rule.",
  },
  _generic: {
    title: "Map what you know",
    minutes: 10,
    steps: ["Write what you already know about this skill in five bullet points.", "Write two questions you still have, and find one answer from documentation."],
    done: "Five bullet points, two questions and one answer.",
  },
};

export const curatedFor = (skillKey) => (CURATED_TASKS[skillKey] ? { key: skillKey, ...CURATED_TASKS[skillKey] } : { key: "_generic", ...CURATED_TASKS._generic });

/** Day 7 deliverables: one practical piece of work per role. */
export const DELIVERABLES = {
  "api-tests": {
    title: "Test a small API endpoint",
    brief:
      "Build (or reuse) one small Java endpoint, for example POST /students that accepts a name and an age, and write automated tests that prove it handles valid and invalid input.",
    checklist: [
      "The endpoint returns a success status for valid input",
      "Missing or blank fields return 400 with a clear message",
      "Out-of-range values (e.g. a negative age) return 400",
      "Tests run with one command (e.g. `mvn test`)",
      "The README explains how to run the app and the tests",
    ],
    fields: [
      { key: "endpoint", label: "Endpoint you tested", placeholder: "POST /students" },
      { key: "tool", label: "Testing tools", placeholder: "JUnit 5, MockMvc" },
      { key: "cases", label: "Number of test cases", placeholder: "6" },
      { key: "learned", label: "One thing you fixed or learned", placeholder: "Returned 400 instead of 500 for a missing body" },
    ],
  },
  "clean-dataset": {
    title: "Clean a dataset and explain one finding",
    brief: "Pick a small public dataset, clean it with Python and pandas, and explain one finding in plain words, backed by a number and a chart or table.",
    checklist: [
      "The dataset and its source are named",
      "Missing values are handled, and you say how",
      "Types, duplicates or outliers are fixed",
      "One chart or summary table supports the finding",
      "The finding is one plain sentence with a number",
    ],
    fields: [
      { key: "dataset", label: "Dataset", placeholder: "City air quality 2024 (data.gov.in)" },
      { key: "rows", label: "Rows after cleaning", placeholder: "1,240" },
      { key: "fix", label: "Main cleaning step", placeholder: "Filled missing PM2.5 readings by station median" },
      { key: "finding", label: "Your finding (one sentence)", placeholder: "Winter readings were 2.3x the summer average" },
    ],
  },
};

const clean = (v) => String(v || "").replace(/\s+/g, " ").trim();

/**
 * Résumé bullet built ONLY from what the student submitted. Missing fields are
 * left as [brackets] for the student to fill — nothing is invented.
 */
export function bulletDraft(roleKey, fields = {}) {
  const f = (k, hint) => clean(fields[k]) || `[${hint}]`;
  if (roleKey === "java-backend-intern") {
    return `Built and tested a ${f("endpoint", "endpoint")} endpoint in Java, writing ${f("cases", "number")} automated tests for valid and invalid input with ${f("tool", "tools")}; ${f("learned", "what you fixed or learned")}.`;
  }
  return `Cleaned the ${f("dataset", "dataset")} dataset (${f("rows", "rows")} rows) in Python/pandas, ${f("fix", "main cleaning step")}, and found that ${f("finding", "your finding")}.`;
}
