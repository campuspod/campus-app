// Prepares the in-browser code runtimes served from /runtimes (F11 Local practice).
// - Copies the pinned Pyodide build from node_modules into public/runtimes/pyodide/<version>/.
// - Verifies the vendored teavm-javac files against MANIFEST.json (SHA-256).
// Fails loudly on any mismatch so a tampered or partial runtime is never shipped.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const sha = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

// Keep in sync with src/lib/shared/runtimes.js.
export const PYODIDE_VERSION = "314.0.8";
export const TEAVM_JAVAC = "2025-06-15";

const pyPkg = JSON.parse(readFileSync(path.join(root, "node_modules/pyodide/package.json"), "utf8"));
if (pyPkg.version !== PYODIDE_VERSION) {
  console.error(`pyodide ${pyPkg.version} is installed but ${PYODIDE_VERSION} is pinned. Run npm ci.`);
  process.exit(1);
}
const pyOut = path.join(root, "public/runtimes/pyodide", PYODIDE_VERSION);
mkdirSync(pyOut, { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  copyFileSync(path.join(root, "node_modules/pyodide", f), path.join(pyOut, f));
}

const jDir = path.join(root, "public/runtimes/teavm-javac", TEAVM_JAVAC);
const manifest = JSON.parse(readFileSync(path.join(jDir, "MANIFEST.json"), "utf8"));
let bad = 0;
for (const [file, hash] of Object.entries(manifest.files)) {
  const p = path.join(jDir, file);
  if (!existsSync(p) || sha(p) !== hash) {
    console.error(`teavm-javac: ${file} is missing or doesn't match MANIFEST.json`);
    bad += 1;
  }
}
if (bad) process.exit(1);
console.log(`runtimes ok: pyodide ${PYODIDE_VERSION}, teavm-javac ${TEAVM_JAVAC}`);
