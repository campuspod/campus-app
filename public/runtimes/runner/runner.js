/*
 * Campus Pod code runner (F11 Local practice). Runs inside <iframe sandbox="allow-scripts">
 * served by /code-runner, i.e. with an opaque origin. Student code only ever executes in
 * Web Workers created here, so a busy loop can't freeze this document or the app, and
 * worker.terminate() always stops it.
 *
 * Protocol (validated both ways):
 *   parent -> runner  {type:"run", id, language:"python"|"java", code, inputs:[string], limits}
 *                     {type:"stop", id}
 *   runner -> parent  {type:"ready", support}
 *                     {type:"phase", id, phase:"loading"|"compiling"|"running", index?}
 *                     {type:"compile_error", id, diagnostics:[{line, column, message}]}
 *                     {type:"case", id, index, status:"ok"|"runtime_error"|"timeout"|"output_limit",
 *                      stdout, stderr, ms}
 *                     {type:"error", id, kind, message}
 *                     {type:"done", id, stopped?}
 */
(function () {
  "use strict";

  var SELF_URL = new URL(location.href);
  var APP_ORIGIN = SELF_URL.origin; // the page that embeds us is served from the same host
  var RT = APP_ORIGIN + "/runtimes/";
  var PYODIDE = RT + "pyodide/314.0.8/";
  var TEAVM = RT + "teavm-javac/2025-06-15/";

  var MAX_CODE = 64 * 1024;
  var MAX_INPUT = 64 * 1024;
  var MAX_CASES = 10;
  var HARD = { loadMs: 120000, compileMs: 60000, runMs: 15000, outputBytes: 256 * 1024 };

  function post(msg) {
    window.parent.postMessage(msg, APP_ORIGIN);
  }

  // ---------- capability checks ----------
  function hasWasm() {
    return typeof WebAssembly === "object" && typeof WebAssembly.instantiate === "function";
  }
  function hasWasmGC() {
    // Minimal module declaring an empty struct type: valid only with WebAssembly GC.
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 3, 1, 95, 0]));
    } catch (e) {
      return false;
    }
  }
  var base = hasWasm() && typeof Worker === "function";
  var support = {
    python: base ? { ok: true } : { ok: false, reason: "This browser can't run WebAssembly in Web Workers. Use a current Chrome, Edge, Firefox or Safari." },
    java: !base
      ? { ok: false, reason: "This browser can't run WebAssembly in Web Workers. Use a current Chrome, Edge, Firefox or Safari." }
      : hasWasmGC()
        ? { ok: true }
        : { ok: false, reason: "Java runs here with WebAssembly GC, which this browser doesn't support. Use Chrome or Edge 119+, Firefox 120+ or Safari 18.2+." },
  };

  // ---------- workers ----------
  function spawn(file) {
    // Workers must come from a blob: URL (our origin is opaque). Browsers refuse to start a
    // *module* worker from a blob:null URL, so this is a classic worker that queues early
    // messages and dynamically imports the real module from /runtimes (served with CORS).
    // The module drains self.__q once it has installed its handler.
    // importScripts is disabled: nothing here needs it, Pyodide uses it to detect (and
    // refuse) classic workers, and student code shouldn't be able to load scripts with it.
    var src =
      "self.__q=[];self.onmessage=function(e){self.__q.push(e)};" +
      "Object.defineProperty(self,'importScripts',{value:function(){throw new TypeError('importScripts is disabled')},configurable:false,writable:false});" +
      "import(" + JSON.stringify(RT + "runner/" + file) + ").catch(function(e){postMessage({type:'import_failed',message:String(e&&e.message||e)})});";
    var url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
    var w = new Worker(url, { name: file });
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 30000);
    return w;
  }

  var python = null; // { worker, ready: Promise }
  var javac = null; // { worker, ready: Promise }
  var active = null; // { id, cancel() }

  function withTimeout(promise, ms, onTimeout) {
    var t;
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        t = setTimeout(function () {
          onTimeout && onTimeout();
          reject({ kind: "timeout" });
        }, ms);
      }),
    ]).finally(function () {
      clearTimeout(t);
    });
  }

  function request(worker, msg, transfer) {
    // One outstanding request per worker; resolves with the first reply.
    return new Promise(function (resolve, reject) {
      function onMessage(e) {
        cleanup();
        resolve(e.data);
      }
      function onError(e) {
        cleanup();
        reject({ kind: "worker_error", message: (e && e.message) || "The runtime stopped unexpectedly." });
      }
      function cleanup() {
        worker.removeEventListener("message", onMessage);
        worker.removeEventListener("error", onError);
      }
      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", onError);
      worker.postMessage(msg, transfer || []);
    });
  }

  // Kill a runtime worker. With a worker argument, only if it is still the current one: a
  // stale timer from a cancelled run must never kill the worker a newer run is loading.
  function killPython(only) {
    if (!python || (only && python.worker !== only)) {
      if (only) only.terminate();
      return;
    }
    python.worker.terminate();
    python = null;
  }
  function killJavac(only) {
    if (!javac || (only && javac.worker !== only)) {
      if (only) only.terminate();
      return;
    }
    javac.worker.terminate();
    javac = null;
  }

  function ensurePython(limits) {
    if (!python) {
      var worker = spawn("python-worker.js");
      var entry = { worker: worker, ready: null };
      var kill = function () {
        killPython(worker);
      };
      entry.ready = withTimeout(request(worker, { type: "init", indexURL: PYODIDE }), limits.loadMs, kill).then(function (r) {
        if (!r || r.type !== "ready") throw { kind: "load_failed", message: (r && r.message) || "Python didn't start." };
        return entry;
      });
      entry.ready.catch(kill);
      python = entry;
    }
    return python.ready;
  }

  function ensureJavac(limits) {
    if (!javac) {
      var worker = spawn("java-compiler-worker.js");
      var entry = { worker: worker, ready: null };
      var kill = function () {
        killJavac(worker);
      };
      entry.ready = withTimeout(request(worker, { type: "init", base: TEAVM }), limits.loadMs, kill).then(function (r) {
        if (!r || r.type !== "ready") throw { kind: "load_failed", message: (r && r.message) || "The Java compiler didn't start." };
        return entry;
      });
      entry.ready.catch(kill);
      javac = entry;
    }
    return javac.ready;
  }

  // ---------- runs ----------
  function cut(s, n) {
    s = String(s || "");
    return s.length > n ? s.slice(0, n) : s;
  }

  async function runPython(job, isCurrent) {
    post({ type: "phase", id: job.id, phase: "loading" });
    await ensurePython(job.limits);
    for (var i = 0; i < job.inputs.length; i += 1) {
      if (!isCurrent()) return;
      // A timeout or output limit kills the interpreter; the next case gets a fresh one.
      var py = await ensurePython(job.limits);
      if (!isCurrent()) return;
      post({ type: "phase", id: job.id, phase: "running", index: i });
      var started = performance.now();
      var r;
      try {
        r = await withTimeout(request(py.worker, { type: "run", code: job.code, input: job.inputs[i], maxOutput: job.limits.outputBytes }), job.limits.runMs, function () {
          killPython(py.worker);
        });
      } catch (e) {
        if (e && e.kind === "timeout") {
          post({ type: "case", id: job.id, index: i, status: "timeout", stdout: "", stderr: "", ms: job.limits.runMs });
          continue; // the next case gets a fresh interpreter
        }
        throw e;
      }
      var ms = Math.round(performance.now() - started);
      if (r.type === "syntax_error") {
        post({ type: "compile_error", id: job.id, diagnostics: r.diagnostics });
        return;
      }
      if (r.type === "output_limit") killPython(py.worker);
      post({
        type: "case",
        id: job.id,
        index: i,
        status: r.type === "output_limit" ? "output_limit" : r.ok ? "ok" : "runtime_error",
        stdout: cut(r.stdout, job.limits.outputBytes),
        stderr: cut(r.stderr, job.limits.outputBytes),
        ms: ms,
      });
    }
  }

  async function runJava(job, isCurrent) {
    post({ type: "phase", id: job.id, phase: "loading" });
    var jc = await ensureJavac(job.limits);
    if (!isCurrent()) return;
    post({ type: "phase", id: job.id, phase: "compiling" });
    job.compiling = true;
    var compiled = await withTimeout(request(jc.worker, { type: "compile", code: job.code, inputs: job.inputs }), job.limits.compileMs, function () {
      killJavac(jc.worker);
    }).catch(function (e) {
      if (e && e.kind === "timeout") throw { kind: "compile_timeout", message: "Compiling took longer than " + job.limits.compileMs / 1000 + " s and was stopped." };
      throw e;
    });
    job.compiling = false;
    if (compiled.type === "compile_error") {
      post({ type: "compile_error", id: job.id, diagnostics: compiled.diagnostics });
      return;
    }
    if (compiled.type !== "compiled") throw { kind: "internal", message: compiled.message || "The Java compiler failed." };

    for (var i = 0; i < job.inputs.length; i += 1) {
      if (!isCurrent()) return;
      post({ type: "phase", id: job.id, phase: "running", index: i });
      var worker = spawn("java-run-worker.js");
      job.runWorker = worker;
      var started = performance.now();
      var r;
      try {
        // Copy (not transfer) so the same module bytes can run every case.
        r = await withTimeout(
          request(worker, { type: "run", runtime: TEAVM + "compiler.wasm-runtime.js", wasm: compiled.wasm, index: i, maxOutput: job.limits.outputBytes }),
          job.limits.runMs,
          function () {
            worker.terminate();
          },
        );
      } catch (e) {
        worker.terminate();
        if (e && e.kind === "timeout") {
          post({ type: "case", id: job.id, index: i, status: "timeout", stdout: "", stderr: "", ms: job.limits.runMs });
          continue;
        }
        throw e;
      }
      worker.terminate();
      job.runWorker = null;
      if (r.type === "import_failed") throw { kind: "load_failed", message: "The Java runtime couldn't load: " + r.message };
      post({
        type: "case",
        id: job.id,
        index: i,
        status: r.type === "output_limit" ? "output_limit" : r.ok ? "ok" : "runtime_error",
        stdout: cut(r.stdout, job.limits.outputBytes),
        stderr: cut(r.stderr, job.limits.outputBytes),
        ms: Math.round(performance.now() - started),
      });
    }
  }

  function clampLimit(v, max, dflt) {
    return typeof v === "number" && isFinite(v) && v > 0 ? Math.min(v, max) : dflt;
  }

  function validRun(d) {
    if (!d || d.type !== "run") return null;
    if (typeof d.id !== "string" || d.id.length < 1 || d.id.length > 64) return null;
    if (d.language !== "python" && d.language !== "java") return null;
    if (typeof d.code !== "string" || d.code.length > MAX_CODE) return null;
    if (!Array.isArray(d.inputs) || d.inputs.length < 1 || d.inputs.length > MAX_CASES) return null;
    var total = 0;
    for (var i = 0; i < d.inputs.length; i += 1) {
      if (typeof d.inputs[i] !== "string") return null;
      total += d.inputs[i].length;
    }
    if (total > MAX_INPUT * MAX_CASES) return null;
    var l = d.limits || {};
    return {
      id: d.id,
      language: d.language,
      code: d.code,
      inputs: d.inputs.slice(),
      limits: {
        loadMs: clampLimit(l.loadMs, HARD.loadMs, 90000),
        compileMs: clampLimit(l.compileMs, HARD.compileMs, 45000),
        runMs: clampLimit(l.runMs, HARD.runMs, 10000),
        outputBytes: clampLimit(l.outputBytes, HARD.outputBytes, 65536),
      },
    };
  }

  function start(job) {
    if (active) active.cancel();
    if (!support[job.language].ok) {
      post({ type: "error", id: job.id, kind: "unsupported", message: support[job.language].reason });
      post({ type: "done", id: job.id });
      return;
    }
    var cancelled = false;
    active = {
      id: job.id,
      cancel: function () {
        cancelled = true;
        // Kill whatever is executing. The Python interpreter and any Java program die; the
        // warm Java compiler is kept unless it was the thing running.
        if (job.language === "python") killPython();
        if (job.runWorker) job.runWorker.terminate();
        if (job.compiling) killJavac();
      },
    };
    var isCurrent = function () {
      return !cancelled;
    };
    var p = job.language === "python" ? runPython(job, isCurrent) : runJava(job, isCurrent);
    p.then(
      function () {
        if (!cancelled) post({ type: "done", id: job.id });
      },
      function (e) {
        if (cancelled) return;
        var kind = (e && e.kind) || "internal";
        var message = (e && e.message) || "The runner stopped unexpectedly.";
        if (kind === "timeout") {
          kind = "load_timeout";
          message = "The runtime took too long to load. Check your connection and try again.";
        }
        post({ type: "error", id: job.id, kind: kind, message: cut(message, 2000) });
        post({ type: "done", id: job.id });
      },
    ).finally(function () {
      if (active && active.id === job.id) active = null;
    });
  }

  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || e.origin !== APP_ORIGIN) return;
    var d = e.data;
    if (d && d.type === "stop" && typeof d.id === "string") {
      if (active && active.id === d.id) {
        var id = active.id;
        active.cancel();
        active = null;
        post({ type: "done", id: id, stopped: true });
      }
      return;
    }
    var job = validRun(d);
    if (job) start(job);
  });

  post({ type: "ready", support: support });
})();
