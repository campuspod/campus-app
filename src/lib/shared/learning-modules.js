/**
 * Learning modules (F15 redesign). Campus Pod's own reviewed lessons — product
 * content, like role templates. One module per skill key. A skill without a
 * module shows an honest "No lesson for this skill yet" state.
 * Checkpoint answers are graded on the server (see learning-progress.js).
 */

const M = (skill, meaning, lesson, example, task, checkpoint) => ({ skill, meaning, lesson, example, task, checkpoint });
const Q = (q, options, answer, explanation) => ({ q, options, answer, explanation });

export const MODULES = [
  M(
    "java",
    "Java is a statically typed, object-oriented language that runs on the JVM. Backend services, Android apps and many enterprise systems are written in it.",
    [
      "Every Java program is made of classes. Code runs from a `public static void main(String[] args)` method, and every variable has a declared type, which the compiler checks before anything runs.",
      "The standard library gives you collections you'll use daily: `ArrayList` (ordered, resizable), `HashMap` (key → value lookups in about O(1)) and `HashSet` (unique values).",
      "Exceptions signal errors. Checked exceptions (like `IOException`) must be caught or declared; unchecked ones (like `NullPointerException`) usually mean a bug to fix rather than catch.",
    ],
    {
      title: "Counting words with a HashMap",
      body: "Map<String, Integer> counts = new HashMap<>();\nfor (String w : text.toLowerCase().split(\"\\\\s+\")) {\n    counts.merge(w, 1, Integer::sum);\n}\n// merge adds 1 to the existing count, or stores 1 for a new word",
    },
    { steps: ["Write a method that returns the most frequent word in a sentence.", "Handle an empty string without throwing.", "Run it on three inputs, including one with mixed case."], doneWhen: "Your method returns the right word for all three inputs." },
    [
      Q("Which collection gives fast lookups by key?", ["ArrayList", "HashMap", "LinkedList"], 1, "HashMap stores key → value pairs and finds a key in about constant time."),
      Q("When does the Java compiler check variable types?", ["Before the program runs", "Only when the line runs", "Never"], 0, "Java is statically typed: type errors are reported at compile time."),
      Q("What usually indicates a bug rather than a condition to catch?", ["IOException", "NullPointerException", "FileNotFoundException"], 1, "NullPointerException is unchecked and usually means a missing null check or initialisation."),
    ],
  ),
  M(
    "python",
    "Python is a readable, dynamically typed language used for scripting, data analysis, automation and web backends.",
    [
      "Python uses indentation for blocks. Variables don't declare types; the value has the type, and you can check it with `type(x)`.",
      "Lists, dictionaries and sets are built in. List comprehensions like `[x * 2 for x in nums if x > 0]` build new lists in one readable line.",
      "Functions are defined with `def`. Prefer small functions that take inputs and return values; they are easier to test.",
    ],
    { title: "Average of valid marks", body: "def average(marks):\n    valid = [m for m in marks if 0 <= m <= 100]\n    return sum(valid) / len(valid) if valid else None\n\naverage([80, 95, -1, 70])  # 81.67" },
    { steps: ["Write a function that returns the highest and lowest value in a list.", "Return None for an empty list.", "Test it with three lists, including an empty one."], doneWhen: "The function returns the right pair (or None) for each list." },
    [
      Q("What does `[x for x in nums if x > 0]` produce?", ["A list of positive numbers", "A count of positives", "A dictionary"], 0, "A list comprehension builds a new list of the items that pass the condition."),
      Q("How does Python mark the body of a function?", ["Curly braces", "Indentation", "The word END"], 1, "Python blocks are defined by indentation."),
      Q("Which structure stores unique items only?", ["list", "set", "tuple"], 1, "A set keeps each value once."),
    ],
  ),
  M(
    "sql",
    "SQL is the language for querying and changing data in relational databases such as PostgreSQL and MySQL.",
    [
      "A query selects columns from tables: `SELECT name FROM students WHERE year = 3`. `WHERE` filters rows before grouping; `HAVING` filters groups after `GROUP BY`.",
      "Joins combine tables on a key. `INNER JOIN` keeps only matching rows; `LEFT JOIN` keeps every row from the left table and fills missing matches with NULL.",
      "Aggregates (`COUNT`, `SUM`, `AVG`) summarise rows, usually with `GROUP BY`. Indexes make lookups on a column fast but slow down writes slightly.",
    ],
    { title: "Colleges with no students", body: "SELECT c.name\nFROM colleges c\nLEFT JOIN students s ON s.college_id = c.id\nWHERE s.id IS NULL;" },
    { steps: ["Using tables students(id, name, college_id) and colleges(id, name), write a query counting students per college.", "Include colleges with zero students.", "Sort by the count, highest first."], doneWhen: "Your query uses LEFT JOIN, GROUP BY and ORDER BY and would include empty colleges." },
    [
      Q("Which join keeps every row from the left table?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN"], 1, "LEFT JOIN keeps all left rows and fills missing right-side values with NULL."),
      Q("Where do you filter on an aggregate like COUNT(*) > 5?", ["WHERE", "HAVING", "ORDER BY"], 1, "HAVING filters groups after aggregation; WHERE runs before grouping."),
      Q("What does an index mainly speed up?", ["Reads that look up a column", "Every write", "Backups"], 0, "Indexes speed up lookups and sorting on the indexed column, at a small cost to writes."),
    ],
  ),
  M(
    "rest",
    "A REST API exposes resources over HTTP: clients use methods like GET and POST on URLs, and the server answers with a status code and (usually) JSON.",
    [
      "Resources are nouns in the path (`/students/42`); methods are the verbs: GET reads, POST creates, PUT/PATCH update, DELETE removes.",
      "Status codes tell the client what happened: 200 OK, 201 Created, 400 Bad Request (invalid input), 401/403 (auth), 404 Not Found, 409 Conflict, 500 Server Error.",
      "Good APIs validate input, return consistent error bodies, and are documented (for example with OpenAPI) so others can use them.",
    ],
    { title: "Create a student", body: "POST /students\nContent-Type: application/json\n{ \"name\": \"Asha\", \"year\": 2 }\n\n→ 201 Created\n{ \"id\": 42, \"name\": \"Asha\", \"year\": 2 }\n\nPOST /students { \"year\": 2 }\n→ 400 Bad Request { \"error\": \"name is required\" }" },
    { steps: ["Design the endpoints for a 'book loan' resource: create, read one, list, return a book.", "For each, write the method, path and success status.", "Add two error cases with their status codes."], doneWhen: "Four endpoints with methods, paths and statuses, plus two error cases." },
    [
      Q("Which status code fits a successful create?", ["200", "201", "204"], 1, "201 Created tells the client a new resource exists (often with its location)."),
      Q("A request is missing a required field. Best status?", ["400", "404", "500"], 0, "400 Bad Request means the client sent invalid input."),
      Q("Which method should not change data?", ["GET", "POST", "DELETE"], 0, "GET is for reading; it should be safe to repeat without side effects."),
    ],
  ),
  M(
    "testing",
    "Testing means writing code that checks your code: unit tests check one function, integration tests check pieces working together.",
    [
      "A good unit test is small and has three parts: arrange the input, act by calling the code, assert the expected result.",
      "Test the happy path and the edges: empty input, boundaries (0, max), invalid values, and error handling.",
      "Tools: JUnit (Java), pytest (Python), Jest/Vitest (JavaScript). Run tests on every change, ideally in CI.",
    ],
    { title: "A pytest for an age parser", body: "def test_rejects_negative_age():\n    with pytest.raises(ValueError):\n        parse_age(\"-3\")\n\ndef test_accepts_valid_age():\n    assert parse_age(\"21\") == 21" },
    { steps: ["Pick any small function you've written.", "Write three tests: one valid input, one boundary, one invalid input.", "Run them and fix anything that fails."], doneWhen: "Three passing tests, including one for invalid input." },
    [
      Q("What are the three parts of a unit test?", ["Arrange, act, assert", "Write, run, delete", "Plan, code, ship"], 0, "Arrange the input, act by calling the code, assert the result."),
      Q("Which input is a boundary case for ages 0–120?", ["25", "120", "\"abc\""], 1, "Boundaries are the edges of the valid range, like 0 and 120."),
      Q("Which tool is a Java testing framework?", ["JUnit", "pytest", "Jest"], 0, "JUnit is the standard Java testing framework."),
    ],
  ),
  M(
    "git",
    "Git is a version-control system: it records snapshots (commits) of your project so you can review history, branch, and collaborate.",
    [
      "The cycle is: edit files, `git add` the changes you want, `git commit -m` with a clear message. Each commit is a snapshot you can return to.",
      "Branches let you work on a change without touching `main`. You merge (or open a pull request) when it's ready.",
      "To undo safely: `git restore` discards local edits, `git revert` creates a new commit that undoes an old one (safe for shared history).",
    ],
    { title: "A feature branch", body: "git switch -c add-login\n# edit files\ngit add src/login.js\ngit commit -m \"Add login form validation\"\ngit push -u origin add-login\n# open a pull request" },
    { steps: ["In any repository, create a branch.", "Make two small commits with clear messages.", "Show them with `git log --oneline` and revert the second one."], doneWhen: "Your log shows two commits plus the revert commit." },
    [
      Q("Which command stages changes for the next commit?", ["git add", "git push", "git log"], 0, "git add stages changes; git commit records them."),
      Q("Safest way to undo a commit others already pulled?", ["git revert", "git reset --hard", "Delete the repo"], 0, "git revert adds a new commit that undoes the old one without rewriting history."),
      Q("Why use a branch?", ["To work without changing main", "To delete history", "To speed up Git"], 0, "Branches isolate work until it's reviewed and merged."),
    ],
  ),
  M(
    "data-structures",
    "Data structures organise data so the operations you need are fast: arrays, linked lists, stacks, queues, hash maps, trees and graphs.",
    [
      "Pick by operation: arrays give fast index access; hash maps give fast lookup by key; stacks are last-in-first-out; queues are first-in-first-out.",
      "Trees keep data in a hierarchy; a balanced binary search tree keeps data sorted with O(log n) search. Graphs model connections (roads, friends, dependencies).",
      "Interviews ask you to justify a choice with its time complexity, not just name a structure.",
    ],
    { title: "Valid brackets with a stack", body: "def valid(s):\n    pairs = {')': '(', ']': '[', '}': '{'}\n    stack = []\n    for ch in s:\n        if ch in '([{': stack.append(ch)\n        elif not stack or stack.pop() != pairs[ch]: return False\n    return not stack" },
    { steps: ["Solve 'first non-repeating character in a string'.", "Use a hash map for counts.", "State the time and space complexity."], doneWhen: "A working solution with O(n) time explained." },
    [
      Q("Which structure is last-in, first-out?", ["Queue", "Stack", "Hash map"], 1, "A stack pops the most recently pushed item first."),
      Q("Average lookup time in a hash map?", ["O(1)", "O(n)", "O(n log n)"], 0, "Hashing finds a key in about constant time on average."),
      Q("Best fit for 'serve requests in arrival order'?", ["Stack", "Queue", "Set"], 1, "A queue is first-in, first-out."),
    ],
  ),
  M(
    "algorithms",
    "Algorithms are step-by-step methods for solving problems. Interviews focus on common patterns and on analysing their cost.",
    [
      "Common patterns: two pointers, sliding window, binary search, BFS/DFS, sorting, and dynamic programming.",
      "Describe cost with Big-O: how time or memory grows with input size n. Prefer O(n) or O(n log n) over O(n²) when n is large.",
      "In interviews, state a brute-force idea first, then improve it, and test with a small example out loud.",
    ],
    { title: "Binary search", body: "def search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target: return mid\n        if nums[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1" },
    { steps: ["Solve 'two numbers that add up to a target' twice: brute force, then with a hash map.", "Compare the complexities.", "Explain the trade-off in two sentences."], doneWhen: "Two solutions and a short comparison." },
    [
      Q("Binary search needs the input to be…", ["Sorted", "Unique", "Small"], 0, "It halves a sorted range on each step."),
      Q("Which is fastest for large n?", ["O(n²)", "O(n log n)", "O(2ⁿ)"], 1, "O(n log n) grows much more slowly than the others."),
      Q("Good first step in an interview problem?", ["State a brute-force idea", "Write code immediately", "Skip examples"], 0, "A brute-force baseline shows understanding and gives you something to improve."),
    ],
  ),
  M(
    "oop",
    "Object-oriented programming organises code into objects that bundle data (fields) with behaviour (methods).",
    [
      "Encapsulation keeps fields private and exposes methods, so an object controls its own state.",
      "Inheritance lets a class reuse another's behaviour; interfaces define what a class can do without saying how. Prefer composition when 'has-a' fits better than 'is-a'.",
      "Polymorphism means code can work with an interface (like `Shape.area()`) without knowing the concrete class.",
    ],
    { title: "An interface with two implementations", body: "interface FineRule { int fine(int daysLate); }\nclass StudentRule implements FineRule { public int fine(int d) { return d * 2; } }\nclass StaffRule implements FineRule { public int fine(int d) { return 0; } }\n// The library calls rule.fine(days) without knowing which rule it has" },
    { steps: ["Model a small parking lot: Vehicle, Car, Bike and ParkingSpot.", "Make fields private with getters.", "Use an interface for pricing so cars and bikes are priced differently."], doneWhen: "Classes with private fields and one interface used polymorphically." },
    [
      Q("What does encapsulation protect?", ["An object's internal state", "Network traffic", "Compile speed"], 0, "Private fields plus methods let the object control its own state."),
      Q("Which relationship suits composition?", ["Car has an Engine", "Car is a Vehicle", "Bike is a Vehicle"], 0, "'Has-a' relationships fit composition."),
      Q("Calling `shape.area()` on any Shape is an example of…", ["Polymorphism", "Encapsulation", "Recursion"], 0, "Code works through the shared interface; each class supplies its own behaviour."),
    ],
  ),
  M(
    "pandas",
    "pandas is the Python library for tables (DataFrames): loading, filtering, grouping and summarising data.",
    [
      "Load with `pd.read_csv`, inspect with `head()`, `info()` and `describe()`. Columns are Series; select with `df['col']`.",
      "Filter rows with boolean masks: `df[df['marks'] >= 40]`. Group and summarise with `df.groupby('branch')['marks'].mean()`.",
      "Fix types with `astype` or `pd.to_datetime`, and handle missing values with `isna()`, `fillna()` or `dropna()` — and say why you chose each.",
    ],
    { title: "Average marks by branch", body: "df = pd.read_csv('marks.csv')\npassed = df[df['marks'] >= 40]\nsummary = passed.groupby('branch')['marks'].agg(['count', 'mean']).round(1)\nprint(summary.sort_values('mean', ascending=False))" },
    { steps: ["Load any small CSV (or build a 10-row DataFrame).", "Filter rows with one condition and group by one column.", "Write two sentences on what the summary shows."], doneWhen: "A grouped summary and two sentences explaining it." },
    [
      Q("Which method shows column types and missing counts?", ["info()", "head()", "plot()"], 0, "info() lists each column's type and non-null count."),
      Q("How do you keep rows where marks ≥ 40?", ["df[df['marks'] >= 40]", "df.marks(40)", "df.drop(40)"], 0, "A boolean mask selects matching rows."),
      Q("Average per branch?", ["df.groupby('branch')['marks'].mean()", "df.mean('branch')", "df['branch'].sum()"], 0, "groupby splits rows by branch; mean summarises each group."),
    ],
  ),
  M(
    "data-cleaning",
    "Data cleaning makes raw data trustworthy: fixing missing values, wrong types, duplicates, inconsistent labels and outliers.",
    [
      "Start by profiling: count missing values per column, check types, and look at unique values for categories ('Delhi', 'delhi', 'New Delhi').",
      "Choose a rule per problem and write it down: drop, fill with a median, or flag. The rule affects your results, so it belongs in your write-up.",
      "Remove exact duplicates, standardise text (trim, lowercase), and treat outliers carefully — some are errors, some are the interesting finding.",
    ],
    { title: "A small cleaning pipeline", body: "df['city'] = df['city'].str.strip().str.title()\ndf['date'] = pd.to_datetime(df['date'], errors='coerce')\ndf = df.drop_duplicates()\ndf['pm25'] = df['pm25'].fillna(df.groupby('station')['pm25'].transform('median'))" },
    { steps: ["Take a small public CSV.", "Find one missing-value problem, one type problem and one duplicate or label problem.", "Fix each and note the rule you used."], doneWhen: "Three fixes, each with a written rule." },
    [
      Q("First step before cleaning?", ["Profile the data", "Delete all nulls", "Plot everything"], 0, "Profiling shows which problems exist and how big they are."),
      Q("'Delhi' and 'delhi ' should be…", ["Standardised to one label", "Kept separate", "Dropped"], 0, "Trim and normalise case so they count as one category."),
      Q("An outlier should be…", ["Checked before removing", "Always removed", "Always kept"], 0, "Some outliers are errors; others are real and important."),
    ],
  ),
  M(
    "statistics",
    "Statistics turns data into sound conclusions: describing data, comparing groups and judging whether a difference is meaningful.",
    [
      "Mean is sensitive to extreme values; median is not. Report the median for skewed data like salaries.",
      "Spread matters as much as the centre: standard deviation or the interquartile range shows how varied the data is.",
      "Correlation isn't causation. Before comparing groups, check sample sizes and whether the groups differ in other ways.",
    ],
    { title: "Mean vs median", body: "Salaries (lakhs): 3, 4, 4, 5, 40\nMean = 56 / 5 = 11.2\nMedian = 4  ← better describes a typical salary here" },
    { steps: ["Pick a small numeric dataset (10–20 values).", "Compute the mean, median and range.", "Explain which centre you would report and why."], doneWhen: "Three numbers and a one-paragraph explanation." },
    [
      Q("Which is less affected by one huge value?", ["Mean", "Median", "Sum"], 1, "The median depends on order, not on the size of extreme values."),
      Q("Two variables move together. This shows…", ["Correlation", "Causation", "Nothing"], 0, "Moving together is correlation; causation needs more evidence."),
      Q("What describes spread?", ["Standard deviation", "Mode", "Count"], 0, "Standard deviation measures how far values are from the mean."),
    ],
  ),
  M(
    "data-visualization",
    "Data visualisation communicates findings with charts and dashboards (matplotlib, seaborn, Tableau, Power BI).",
    [
      "Match the chart to the question: line for change over time, bar for comparing categories, scatter for relationships, histogram for distributions.",
      "Label axes with units, title the chart with the finding, and start bar axes at zero.",
      "Use colour to highlight one point, not to decorate. Fewer, clearer charts beat many busy ones.",
    ],
    { title: "A labelled bar chart", body: "ax = summary['mean'].plot(kind='bar')\nax.set_title('Mechanical leads average marks (2024)')\nax.set_xlabel('Branch')\nax.set_ylabel('Average marks (out of 100)')\nax.set_ylim(0, 100)" },
    { steps: ["Take one question from a dataset you have.", "Make one chart that answers it.", "Give it a title that states the finding and labelled axes."], doneWhen: "One chart with a finding as its title and labelled axes." },
    [
      Q("Best chart for change over time?", ["Line", "Pie", "Scatter"], 0, "Line charts show trends over a continuous time axis."),
      Q("Bar chart axes should usually start at…", ["Zero", "The smallest value", "Any value"], 0, "Starting at zero keeps bar lengths honest."),
      Q("A good chart title…", ["States the finding", "Says 'Chart 1'", "Is left empty"], 0, "Titles that state the finding tell the reader what to notice."),
    ],
  ),
  M(
    "javascript",
    "JavaScript is the language of the web: it runs in every browser and, with Node.js, on servers.",
    [
      "Use `const` by default and `let` when a value changes. Functions are values; arrow functions (`x => x * 2`) are common.",
      "Arrays have powerful methods: `map`, `filter`, `reduce`, `find`. Objects hold key–value data.",
      "Asynchronous code uses Promises and `async/await`: `const res = await fetch(url)` waits without blocking the page.",
    ],
    { title: "Fetch and filter", body: "async function activeUsers() {\n  const res = await fetch('/api/users');\n  if (!res.ok) throw new Error(`HTTP ${res.status}`);\n  const users = await res.json();\n  return users.filter((u) => u.active).map((u) => u.name);\n}" },
    { steps: ["Write a function that takes an array of marks and returns the names of students who passed.", "Use filter and map.", "Handle an empty array."], doneWhen: "Your function returns the right names for two inputs." },
    [
      Q("Which keyword for a value that never changes?", ["const", "let", "var"], 0, "const prevents reassignment."),
      Q("What does `await` do?", ["Waits for a Promise", "Stops the browser", "Creates a loop"], 0, "await pauses the async function until the Promise settles."),
      Q("Which method keeps matching items?", ["filter", "map", "reduce"], 0, "filter returns a new array of items that pass the test."),
    ],
  ),
  M(
    "react",
    "React builds user interfaces from components: functions that take props and return UI, re-rendering when state changes.",
    [
      "Components are functions returning JSX. Props pass data down; state (`useState`) holds data that changes.",
      "Never change state directly — call the setter so React re-renders. Lists need a stable `key` on each item.",
      "Effects (`useEffect`) run side effects like fetching after render; keep them small and clean them up.",
    ],
    { title: "A counter component", body: "function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>;\n}" },
    { steps: ["Build a to-do list component with an input and an Add button.", "Store items in state and render them with keys.", "Add a Remove button for each item."], doneWhen: "Items can be added and removed, and each list item has a key." },
    [
      Q("How do you update state?", ["Call the setter from useState", "Assign to the variable", "Edit the DOM"], 0, "The setter tells React to re-render with the new value."),
      Q("Why do list items need keys?", ["So React can track items", "For styling", "For SEO"], 0, "Keys let React match items between renders."),
      Q("Where should data fetching usually go?", ["useEffect", "The JSX", "A CSS file"], 0, "Side effects like fetching belong in effects (or a data library)."),
    ],
  ),
  M(
    "auth",
    "Authentication proves who a user is; authorization decides what they're allowed to do.",
    [
      "Passwords are never stored as plain text — store a slow hash (bcrypt, argon2). Sessions or tokens (like JWTs) identify the user on later requests.",
      "Authorization checks happen on the server for every request: a logged-in user may still not be allowed to read someone else's data.",
      "Use HTTPS, short-lived tokens, and return 401 for 'not signed in' and 403 for 'signed in but not allowed'.",
    ],
    { title: "Owner-only check", body: "app.get('/notes/:id', requireUser, async (req, res) => {\n  const note = await Notes.findOne({ _id: req.params.id, ownerId: req.user.id });\n  if (!note) return res.status(404).end(); // missing and not-yours look the same\n  res.json(note);\n});" },
    { steps: ["Sketch the login flow for a small app: sign-up, sign-in, sign-out.", "Say how passwords are stored.", "Write one server check that stops a user reading another user's data."], doneWhen: "A flow, a storage rule and one authorization check." },
    [
      Q("Authorization answers…", ["What may this user do?", "Who is this user?", "Is the network up?"], 0, "Authentication is who; authorization is what they may do."),
      Q("How should passwords be stored?", ["As a slow hash", "As plain text", "Encrypted in the URL"], 0, "A slow, salted hash like bcrypt or argon2."),
      Q("Signed in but not allowed. Status?", ["403", "401", "200"], 0, "403 Forbidden: identity known, access denied."),
    ],
  ),
  M(
    "docker",
    "Docker packages an app and its dependencies into a container image that runs the same way on any machine.",
    [
      "A Dockerfile lists steps: a base image, copy your code, install dependencies, and the command to start.",
      "`docker build` creates an image; `docker run` starts a container from it. Ports are published with `-p host:container`.",
      "Keep images small (slim base images, .dockerignore) and never bake secrets into an image.",
    ],
    { title: "A Node.js Dockerfile", body: "FROM node:22-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nEXPOSE 3000\nCMD [\"node\", \"server.js\"]" },
    { steps: ["Write a Dockerfile for any small app you have.", "Build and run it, publishing its port.", "Add a .dockerignore that excludes node_modules or your virtualenv."], doneWhen: "The container starts and responds on the published port." },
    [
      Q("What creates an image?", ["docker build", "docker run", "docker ps"], 0, "build reads the Dockerfile and produces an image."),
      Q("Where should secrets go?", ["Runtime environment, not the image", "In the Dockerfile", "In the image name"], 0, "Images are shared; pass secrets at runtime."),
      Q("`-p 8080:3000` means…", ["Host 8080 → container 3000", "Container 8080 → host 3000", "Two containers"], 0, "Host port first, container port second."),
    ],
  ),
];

const BY_SKILL = new Map(MODULES.map((m) => [m.skill, m]));
export const moduleFor = (skill) => BY_SKILL.get(skill) || null;
export const MODULE_SECTIONS = ["meaning", "why", "lesson", "example", "task", "checkpoint"];
export const PASS_MARK = 2; // of 3 checkpoint questions

/** Module without answers (for the page). */
export function publicModule(m) {
  return { ...m, checkpoint: m.checkpoint.map(({ q, options }) => ({ q, options })) };
}
