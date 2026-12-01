// Campus Pod Local practice: Python 3 via Pyodide, inside the sandboxed runner's worker.
// Messages: {type:"init", indexURL} -> {type:"ready"} | {type:"load_failed", message}
//           {type:"run", code, input, maxOutput} -> {type:"result", ok, stdout, stderr}
//                                                 | {type:"syntax_error", diagnostics}
//                                                 | {type:"output_limit", stdout, stderr}
let pyodide = null;
let out = { stdout: "", stderr: "", bytes: 0, max: 65536, limited: false };
const dec = { stdout: new TextDecoder(), stderr: new TextDecoder() };

function sink(stream) {
  return {
    isatty: false,
    write(buf) {
      if (out.limited) return buf.length;
      out.bytes += buf.length;
      out[stream] += dec[stream].decode(buf, { stream: true });
      if (out.bytes > out.max) {
        out.limited = true;
        // The runner terminates this worker as soon as it sees this.
        postMessage({ type: "output_limit", stdout: out.stdout.slice(0, out.max), stderr: out.stderr.slice(0, out.max) });
      }
      return buf.length;
    },
  };
}

const HELPERS = `
import sys, io, traceback

def _cp_check(src):
    try:
        compile(src, "main.py", "exec")
        return None
    except SyntaxError as e:
        return [e.lineno or 0, e.offset or 0, f"{type(e).__name__}: {e.msg}"]

def _cp_run(src, data):
    sys.stdin = io.TextIOWrapper(io.BytesIO(data.encode("utf-8")), encoding="utf-8")
    ns = {"__name__": "__main__", "__builtins__": __builtins__}
    ok = True
    try:
        exec(compile(src, "main.py", "exec"), ns)
    except SystemExit as e:
        c = e.code
        if not (c is None or c == 0):
            ok = False
            if not isinstance(c, int):
                print(c, file=sys.stderr)
    except BaseException as e:
        ok = False
        tb = e.__traceback__
        # Hide this helper's frame; keep the student's frames.
        while tb is not None and tb.tb_frame.f_code.co_filename != "main.py":
            tb = tb.tb_next
        traceback.print_exception(type(e), e, tb, file=sys.stderr)
    finally:
        try:
            sys.stdout.flush()
            sys.stderr.flush()
        except Exception:
            pass
    return ok
`;

self.onmessage = async (e) => {
  const msg = e.data || {};
  if (msg.type === "init") {
    try {
      const { loadPyodide } = await import(`${msg.indexURL}pyodide.mjs`);
      pyodide = await loadPyodide({ indexURL: msg.indexURL, fullStdLib: false });
      pyodide.setStdout(sink("stdout"));
      pyodide.setStderr(sink("stderr"));
      pyodide.runPython(HELPERS);
      postMessage({ type: "ready", version: pyodide.version });
    } catch (err) {
      postMessage({ type: "load_failed", message: `Python couldn't start: ${err && err.message ? err.message : err}` });
    }
    return;
  }
  if (msg.type === "run" && pyodide) {
    const syntax = pyodide.globals.get("_cp_check")(msg.code);
    if (syntax) {
      const [line, column, message] = syntax.toJs();
      syntax.destroy();
      postMessage({ type: "syntax_error", diagnostics: [{ line, column, message }] });
      return;
    }
    out = { stdout: "", stderr: "", bytes: 0, max: msg.maxOutput || 65536, limited: false };
    dec.stdout = new TextDecoder();
    dec.stderr = new TextDecoder();
    const ok = pyodide.globals.get("_cp_run")(msg.code, msg.input || "");
    if (out.limited) return;
    out.stdout += dec.stdout.decode();
    out.stderr += dec.stderr.decode();
    postMessage({ type: "result", ok: Boolean(ok), stdout: out.stdout, stderr: out.stderr });
  }
};

// Messages that arrived before this module loaded (see spawn() in runner.js).
for (const e of self.__q || []) self.onmessage(e);
self.__q = null;
