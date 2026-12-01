"use client";

import { LOCAL_LIMITS } from "@/lib/shared/runtimes";

/**
 * Parent side of the sandboxed Local practice runner (F11).
 *
 * The runner is an <iframe sandbox="allow-scripts" src="/code-runner"> — deliberately
 * without allow-same-origin, so it has an opaque origin and can't read Campus Pod cookies,
 * storage, page data or call authenticated APIs. Messages from it are accepted only from
 * that frame's window with origin "null" and are shape-checked and size-capped here.
 * The iframe is created on first use (runtimes load on demand).
 */
const PHASES = new Set(["loading", "compiling", "running"]);
const CASE_STATUSES = new Set(["ok", "runtime_error", "timeout", "output_limit"]);
const ERROR_KINDS = new Set(["unsupported", "load_failed", "load_timeout", "compile_timeout", "worker_error", "internal"]);
const MAX_TEXT = 256 * 1024;

const str = (v, max = MAX_TEXT) => (typeof v === "string" ? v.slice(0, max) : "");
const int = (v) => (Number.isInteger(v) && v >= 0 && v < 1e9 ? v : 0);

function clean(d, id) {
  if (!d || typeof d !== "object" || typeof d.type !== "string") return null;
  if (d.type === "ready") {
    const s = d.support || {};
    const side = (x) => ({ ok: Boolean(x && x.ok), reason: str(x && x.reason, 500) });
    return { type: "ready", support: { python: side(s.python), java: side(s.java) } };
  }
  if (d.id !== id) return null;
  switch (d.type) {
    case "phase":
      return PHASES.has(d.phase) ? { type: "phase", phase: d.phase, index: int(d.index) } : null;
    case "compile_error":
      return {
        type: "compile_error",
        diagnostics: (Array.isArray(d.diagnostics) ? d.diagnostics.slice(0, 50) : []).map((x) => ({ line: int(x?.line), column: int(x?.column), message: str(x?.message, 2000) })),
      };
    case "case":
      return CASE_STATUSES.has(d.status) ? { type: "case", index: int(d.index), status: d.status, stdout: str(d.stdout), stderr: str(d.stderr), ms: int(d.ms) } : null;
    case "error":
      return { type: "error", kind: ERROR_KINDS.has(d.kind) ? d.kind : "internal", message: str(d.message, 2000) };
    case "done":
      return { type: "done", stopped: d.stopped === true };
    default:
      return null;
  }
}

export class CodeRunner {
  constructor() {
    this.frame = null;
    this.ready = null;
    this.support = null;
    this.job = null;
    this.onWindowMessage = this.onWindowMessage.bind(this);
  }

  /** Create the sandboxed iframe and wait for its capability report. */
  ensure() {
    if (this.ready) return this.ready;
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("aria-hidden", "true");
    frame.setAttribute("tabindex", "-1");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.title = "Code runner";
    frame.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
    frame.src = "/code-runner";
    this.frame = frame;
    window.addEventListener("message", this.onWindowMessage);
    this.ready = new Promise((resolve, reject) => {
      this.resolveReady = resolve;
      this.readyTimer = setTimeout(() => {
        this.destroy();
        reject(new Error("The code runner didn't start. Reload the page and try again."));
      }, 20_000);
    });
    document.body.appendChild(frame);
    return this.ready;
  }

  onWindowMessage(e) {
    if (!this.frame || e.source !== this.frame.contentWindow || e.origin !== "null") return;
    const msg = clean(e.data, this.job?.id);
    if (!msg) return;
    if (msg.type === "ready") {
      clearTimeout(this.readyTimer);
      this.support = msg.support;
      this.resolveReady?.(msg.support);
      return;
    }
    const job = this.job;
    if (!job) return;
    if (msg.type === "done") {
      this.finish(msg.stopped ? { stopped: true } : {});
      return;
    }
    job.onEvent(msg);
  }

  /**
   * Run code against one or more inputs. Resolves when the run ends (never rejects for
   * student-code problems; those arrive as events). onEvent gets phase / compile_error /
   * case / error events.
   */
  async run({ language, code, inputs }, onEvent) {
    const support = await this.ensure();
    if (this.job) this.stop();
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
    const limits = { loadMs: LOCAL_LIMITS.loadMs, compileMs: LOCAL_LIMITS.compileMs, runMs: LOCAL_LIMITS.runMs, outputBytes: LOCAL_LIMITS.outputBytes };
    return new Promise((resolve) => {
      // Watchdog: if the runner itself stops answering, tear the iframe down.
      const budget = limits.loadMs + limits.compileMs + inputs.length * (limits.runMs + 2_000) + 5_000;
      const watchdog = setTimeout(() => {
        onEvent({ type: "error", kind: "internal", message: "The runner stopped responding and was restarted." });
        this.finish({ restarted: true });
        this.destroy();
      }, budget);
      this.job = { id, onEvent, resolve, watchdog, support };
      this.frame.contentWindow.postMessage({ type: "run", id, language, code, inputs, limits }, "*");
    });
  }

  finish(result) {
    const job = this.job;
    if (!job) return;
    clearTimeout(job.watchdog);
    clearTimeout(job.stopTimer);
    this.job = null;
    job.resolve(result);
  }

  /** Stop the active run. Falls back to destroying the sandbox if it doesn't confirm quickly. */
  stop() {
    const job = this.job;
    if (!job) return;
    this.frame?.contentWindow?.postMessage({ type: "stop", id: job.id }, "*");
    job.stopTimer = setTimeout(() => {
      if (this.job === job) {
        this.finish({ stopped: true });
        this.destroy();
      }
    }, 1_500);
  }

  destroy() {
    window.removeEventListener("message", this.onWindowMessage);
    clearTimeout(this.readyTimer);
    this.frame?.remove();
    this.frame = null;
    this.ready = null;
    this.support = null;
  }
}
