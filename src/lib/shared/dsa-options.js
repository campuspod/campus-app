export const DSA_LANGUAGES = [
  { value: "java", label: "Java" },
  { value: "python", label: "Python" },
  { value: "cpp", label: "C++" },
  { value: "javascript", label: "JavaScript" },
];

export const DSA_DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export const DSA_STATUSES = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "solved", label: "Solved" },
];

export const VERDICT_LABELS = {
  accepted: "Accepted",
  wrong_answer: "Wrong answer",
  runtime_error: "Runtime error",
  time_limit: "Time limit exceeded",
  compile_error: "Compile error",
  judge_error: "Runner error",
};

export const CODE_MAX = 64 * 1024;

/** Neutral starter code (reads stdin, prints stdout). */
export const STARTERS = {
  java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        // read input, print the answer\n    }\n}\n",
  python: "import sys\n\ndef main():\n    data = sys.stdin.read()\n    # read input, print the answer\n\nmain()\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // read input, print the answer\n    return 0;\n}\n",
  javascript: "const input = require(\"fs\").readFileSync(0, \"utf8\");\n// read input, print the answer\n",
};
