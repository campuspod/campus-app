// Campus Pod Local practice: runs one compiled Java program (TeaVM WasmGC module) for one
// input. A fresh worker is used per run, so terminate() is a clean Stop/timeout.
// Message: {type:"run", runtime, wasm, index, maxOutput}
//   -> {type:"result", ok, stdout, stderr} | {type:"output_limit", stdout, stderr}
self.onmessage = async (e) => {
  const msg = e.data || {};
  if (msg.type !== "run") return;
  const max = msg.maxOutput || 65536;
  const out = { stdout: "", stderr: "" };
  let size = 0;
  let limited = false;
  const put = (stream) => (ch) => {
    if (limited) return;
    out[stream] += String.fromCharCode(ch);
    size += 1;
    if (size > max) {
      limited = true;
      postMessage({ type: "output_limit", stdout: out.stdout, stderr: out.stderr });
      throw new Error("output limit"); // unwinds the Java program
    }
  };
  let ok = true;
  try {
    const { load } = await import(msg.runtime);
    const app = await load(new Uint8Array(msg.wasm), {
      installImports(o) {
        o.teavmConsole.putcharStdout = put("stdout");
        o.teavmConsole.putcharStderr = put("stderr");
      },
    });
    await app.exports.main([String(msg.index)]);
  } catch (err) {
    if (limited) return;
    ok = false;
    // Java exceptions were already printed by the launcher ("Exception in thread main ...").
    // WebAssembly traps can't be caught in Java, so name them the way the JVM would.
    if (!/Exception in thread/.test(out.stderr)) {
      const raw = String((err && err.message) || err);
      const known = [
        [/array element access out of bounds|index out of bounds/i, "java.lang.ArrayIndexOutOfBoundsException"],
        [/null pointer|null reference|dereferencing a null/i, "java.lang.NullPointerException"],
        [/call stack size|stack overflow|too much recursion/i, "java.lang.StackOverflowError"],
        [/divide by zero|division by zero/i, "java.lang.ArithmeticException: / by zero"],
        [/illegal cast|cast failure/i, "java.lang.ClassCastException"],
        [/out of memory|allocation failed/i, "java.lang.OutOfMemoryError"],
      ].find(([re]) => re.test(raw));
      const line = known ? `Exception in thread "main" ${known[1]} (${raw})` : `Runtime error: ${raw}`;
      out.stderr += (out.stderr && !out.stderr.endsWith("\n") ? "\n" : "") + line + "\n";
    }
  }
  if (!limited) postMessage({ type: "result", ok, stdout: out.stdout, stderr: out.stderr });
};

// Messages that arrived before this module loaded (see spawn() in runner.js).
for (const e of self.__q || []) self.onmessage(e);
self.__q = null;
