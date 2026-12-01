/**
 * In-browser "Local practice" runtimes (F11). Versions must match scripts/runtimes.mjs
 * and public/runtimes/runner/runner.js.
 */
export const LOCAL_LANGUAGES = ["python", "java"];

export const RUNTIME_LABELS = {
  python: "Python 3.14 (Pyodide 314.0.8)",
  java: "Java (OpenJDK javac + TeaVM, in your browser)",
};

export const LOCAL_LIMITS = Object.freeze({
  loadMs: 90_000, // first download + init of a runtime
  compileMs: 45_000, // javac + TeaVM
  runMs: 10_000, // each program run
  outputBytes: 64 * 1024,
  inputBytes: 64 * 1024,
  maxCases: 10,
});

/** Sample-output comparison: ignore trailing spaces on each line and trailing blank lines. */
export function normalizeOutput(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n+$/, "");
}

export function outputsMatch(actual, expected) {
  return normalizeOutput(actual) === normalizeOutput(expected);
}
