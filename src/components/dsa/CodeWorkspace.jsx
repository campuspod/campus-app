"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { CodeRunner } from "@/lib/client/code-runner";
import { CODE_MAX, DSA_LANGUAGES, STARTERS, VERDICT_LABELS } from "@/lib/shared/dsa-options";
import { LOCAL_LANGUAGES, LOCAL_LIMITS, RUNTIME_LABELS, outputsMatch } from "@/lib/shared/runtimes";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import { CancelConfirm, PauseOverlay, ProblemPanel, ProctorIntro, useProctor } from "./ProctoredAttempt";
import styles from "./dsa.module.scss";

const PHASE_TEXT = {
  loading: {
    python: "Loading Python (first run downloads the runtime)…",
    java: "Loading the Java compiler (first run downloads it)…",
  },
  compiling: { java: "Compiling Main.java…" },
  running: { python: "Running…", java: "Running…" },
};

const STATUS_TEXT = {
  ok: "Finished",
  runtime_error: "Runtime error",
  timeout: `Time limit: stopped after ${LOCAL_LIMITS.runMs / 1000} s`,
  output_limit: `Output limit: stopped after ${LOCAL_LIMITS.outputBytes / 1024} KB of output`,
};

/**
 * Editor + language + autosaved drafts.
 * Java/Python: Local practice in a sandboxed in-browser runner (never ranked).
 * Submit (and judge runs for other languages) go through the trusted external judge.
 */
export function CodeWorkspace({ problemId, languages, drafts, initialLanguage, judgeReady, samples, problem, initialAttempt = null }) {
  const router = useRouter();
  const uid = useId();
  const allowed = DSA_LANGUAGES.filter((l) => languages.includes(l.value));
  const [language, setLanguage] = useState(initialLanguage && languages.includes(initialLanguage) ? initialLanguage : allowed[0].value);
  const [codeByLang, setCodeByLang] = useState(() => Object.fromEntries(allowed.map((l) => [l.value, drafts[l.value] ?? STARTERS[l.value]])));
  const [saveState, setSaveState] = useState("saved");
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  const [result, setResult] = useState(null);
  const [customInput, setCustomInput] = useState(samples[0]?.input ?? "");
  const [local, setLocal] = useState({ phase: "idle" });
  const [support, setSupport] = useState(null);
  const timer = useRef(null);
  const runner = useRef(null);
  const shellRef = useRef(null);
  const editorRef = useRef(null);
  const [notice, setNotice] = useState("");
  const code = codeByLang[language];
  const isLocal = LOCAL_LANGUAGES.includes(language);
  const running = local.phase !== "idle";
  const proctor = useProctor({
    problemId,
    initialAttempt,
    shellRef,
    editorRef,
    language,
  });
  const proctored = proctor.active;
  const locked = proctored && proctor.paused;

  async function saveNow(lang = language, value = codeByLang[lang]) {
    setSaveState("saving");
    const res = await postJson(`/api/dsa/${problemId}`, {
      action: "draft",
      language: lang,
      code: value,
    });
    setSaveState(res.ok ? "saved" : "error");
  }

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      runner.current?.destroy();
    },
    [],
  );

  function onChange(value) {
    if (locked) return; // paused attempts are read-only
    setCodeByLang((s) => ({ ...s, [language]: value }));
    setSaveState("pending");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveNow(language, value), 1200);
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && isLocal && !running) {
      e.preventDefault();
      runLocal(proctored ? "samples" : "custom");
      return;
    }
    if (locked) return;
    if (e.key === "Tab" && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: s, selectionEnd: end } = el;
      const next = `${code.slice(0, s)}    ${code.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => el.setSelectionRange(s + 4, s + 4));
    }
  }

  function changeLanguage(next) {
    if (running) runner.current?.stop();
    setLanguage(next);
    setLocal({ phase: "idle" });
  }

  // ---------- Local practice (in-browser, sandboxed) ----------
  async function runLocal(kind) {
    if (running) return;
    if (saveState === "pending") {
      clearTimeout(timer.current);
      saveNow(); // drafts still save to Campus Pod; the code itself runs only in the browser
    }
    const lang = language;
    const tests = kind === "samples" ? samples.slice(0, LOCAL_LIMITS.maxCases) : [{ input: customInput, output: null }];
    if (kind === "custom" && new Blob([customInput]).size > LOCAL_LIMITS.inputBytes) {
      setLocal({
        phase: "idle",
        kind,
        error: {
          message: `Custom input is limited to ${LOCAL_LIMITS.inputBytes / 1024} KB.`,
        },
      });
      return;
    }
    const state = {
      phase: "loading",
      kind,
      lang,
      cases: [],
      diagnostics: null,
      error: null,
      stopped: false,
    };
    setLocal({ ...state });
    runner.current ||= new CodeRunner();
    try {
      const done = await runner.current.run({ language: lang, code, inputs: tests.map((t) => t.input) }, (ev) => {
        if (ev.type === "phase") state.phase = ev.phase;
        if (ev.type === "compile_error") state.diagnostics = ev.diagnostics;
        if (ev.type === "error") state.error = ev;
        if (ev.type === "case") {
          const expected = tests[ev.index]?.output;
          state.cases = [
            ...state.cases,
            {
              ...ev,
              expected,
              passed: expected != null && ev.status === "ok" && outputsMatch(ev.stdout, expected),
            },
          ];
        }
        setLocal({ ...state });
      });
      if (runner.current?.support) setSupport(runner.current.support);
      setLocal({ ...state, phase: "idle", stopped: Boolean(done?.stopped) });
      // Placement Sprint: sample-test counts (never code) count as practice for a matching sprint task.
      if (kind === "samples" && !done?.stopped && !state.diagnostics && !state.error && state.cases.length === tests.length) {
        void postJson("/api/learning/sprint", { action: "local", problemId, passed: state.cases.filter((c) => c.passed).length, total: tests.length });
      }
    } catch (err) {
      setLocal({
        ...state,
        phase: "idle",
        error: { kind: "load_failed", message: err.message },
      });
    }
  }

  function stopLocal() {
    runner.current?.stop();
  }

  // ---------- Trusted judge ----------
  async function evaluate(kind) {
    clearTimeout(timer.current);
    setBusy(kind);
    setAlert(null);
    setResult(null);
    const res = await postJson(`/api/dsa/${problemId}`, {
      action: kind,
      language,
      code,
    });
    setBusy(null);
    setSaveState("saved");
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setResult({ ...res.data, kind });
    router.refresh();
  }

  async function proctoredSubmit() {
    clearTimeout(timer.current);
    setResult(null);
    setAlert(null);
    const r = await proctor.submit(code);
    if (!r) return;
    setSaveState("saved");
    setResult({ ...r, kind: "submit", proctored: true });
    setNotice("");
    router.refresh();
  }

  function startProctored() {
    setNotice("");
    setResult(null);
    if (running) runner.current?.stop();
    proctor.start(); // synchronous: fullscreen needs the click's user activation
  }

  const cancelled = () => setNotice("Proctored attempt cancelled. Nothing was submitted; your code is kept as a draft.");

  const langLabel = allowed.find((l) => l.value === language)?.label;
  const unsupported = support && isLocal && !support[language]?.ok ? support[language].reason : null;

  return (
    <div ref={shellRef} className={proctored ? styles.proctorShell : styles.workspaceShell} data-paused={locked || undefined}>
      {proctored ? (
        <header className={styles.proctorBar} inert={locked || undefined}>
          <div className={styles.proctorBarTitle}>
            <Icon name="lock" size={18} />
            <strong>Proctored attempt</strong>
            <span className={styles.proctorState} data-state={locked ? "paused" : proctor.phase === "submitting" ? "busy" : "live"}>
              {locked ? "Paused" : proctor.phase === "submitting" ? "Submitting…" : "In progress"}
            </span>
          </div>
          <p className={styles.proctorNote} role="status" aria-live="polite">
            {proctor.blockedNote}
          </p>
          <div className={styles.proctorBarActions}>
            {proctor.confirmCancel && !locked ? (
              <CancelConfirm proctor={proctor} onCancelled={cancelled} />
            ) : (
              <>
                <button type="button" className={`btn ${styles.stopBtn}`} onClick={() => proctor.setConfirmCancel(true)} disabled={proctor.phase === "submitting"}>
                  Cancel attempt
                </button>
                <button type="button" className="btn btn-primary" onClick={proctoredSubmit} disabled={locked || proctor.phase === "submitting"}>
                  {proctor.phase === "submitting" ? "Submitting…" : "Submit"}
                </button>
              </>
            )}
          </div>
        </header>
      ) : null}
      <div className={proctored ? styles.proctorBody : styles.workspaceBody} inert={locked || undefined}>
        {proctored && problem ? <ProblemPanel problem={problem} /> : null}
        <section className={styles.workspace} aria-label="Code editor">
          {proctored && proctor.error?.where === "submit" ? (
            <p className={styles.proctorError} role="alert">
              {proctor.error.message}
            </p>
          ) : null}
          <div className={styles.toolbar}>
            <label htmlFor={`${uid}-lang`} className={styles.langLabel}>
              Language
            </label>
            <select id={`${uid}-lang`} className="input" value={language} onChange={(e) => changeLanguage(e.target.value)} disabled={locked || proctor.phase === "submitting"}>
              {allowed.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
            <span className={styles.saveState} aria-live="polite">
              {saveState === "saving" ? "Saving…" : saveState === "pending" ? "Unsaved changes" : saveState === "error" ? "Couldn't save draft" : "Draft saved"}
            </span>
          </div>
          <label htmlFor={`${uid}-code`} className="visually-hidden">
            Your solution in {langLabel}
          </label>
          <textarea
            ref={editorRef}
            id={`${uid}-code`}
            className={styles.editor}
            readOnly={locked}
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => saveState === "pending" && saveNow()}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            maxLength={CODE_MAX}
            rows={22}
            aria-describedby={isLocal ? `${uid}-kbd` : undefined}
          />

          {isLocal ? (
            <div className={styles.local} aria-labelledby={`${uid}-local`}>
              <div className={styles.localHead}>
                <h2 id={`${uid}-local`} className={styles.localTitle}>
                  Local practice
                </h2>
                <span className={styles.localTag}>Runs in your browser · not ranked</span>
              </div>
              <p id={`${uid}-kbd`} className={styles.localNote}>
                {RUNTIME_LABELS[language]}. Your code never leaves this page to run. {proctored ? "Press Ctrl+Enter to run the sample tests." : "Press Ctrl+Enter to run with your input."}
                {language === "java" ? " Your class must be public class Main." : ""}
              </p>
              {unsupported ? (
                <p className={styles.notice} role="alert">
                  <Icon name="flag" size={18} /> {unsupported}
                </p>
              ) : null}
              {!proctored ? (
                <div className="field">
                  <label className="label" htmlFor={`${uid}-stdin`}>
                    Custom input
                  </label>
                  <textarea
                    id={`${uid}-stdin`}
                    className={`input ${styles.stdin}`}
                    rows={4}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !running) {
                        e.preventDefault();
                        runLocal("custom");
                      }
                    }}
                    spellCheck={false}
                    placeholder="Text your program reads from standard input"
                  />
                </div>
              ) : null}
              <div className={styles.localActions}>
                {!proctored ? (
                  <button type="button" className="btn btn-outline" onClick={() => runLocal("custom")} disabled={running || Boolean(unsupported)}>
                    <Icon name="arrow" size={16} /> Run locally
                  </button>
                ) : null}
                <button type="button" className="btn btn-outline" onClick={() => runLocal("samples")} disabled={running || Boolean(unsupported) || !samples.length}>
                  Run sample tests
                </button>
                {running ? (
                  <button type="button" className={`btn ${styles.stopBtn}`} onClick={stopLocal}>
                    <Icon name="x" size={16} /> Stop
                  </button>
                ) : null}
                <span className={styles.phase} role="status" aria-live="polite">
                  {running
                    ? (PHASE_TEXT[local.phase]?.[local.lang] ?? "Working…") +
                      (local.kind === "samples" && local.phase === "running" ? ` (sample ${local.cases.length + 1} of ${Math.min(samples.length, LOCAL_LIMITS.maxCases)})` : "")
                    : ""}
                </span>
              </div>
              <LocalOutput local={local} onRetry={() => runLocal(local.kind || "custom")} language={language} />
            </div>
          ) : null}

          {!judgeReady && !proctored ? (
            <p className={styles.notice}>
              <Icon name="clock" size={18} />
              {isLocal
                ? " The judge isn't configured yet, so Submit is off and nothing is ranked. Local practice still works."
                : " The code runner isn't configured yet, so code can't be run. Your draft is saved as you type."}
            </p>
          ) : null}
          <FormAlert alert={alert} />
          {notice ? (
            <p className={styles.notice} role="status">
              <Icon name="flag" size={18} /> {notice}
            </p>
          ) : null}
          {result ? (
            <div className={styles.result} data-verdict={result.verdict} role="status">
              <p className={styles.verdict}>
                {result.proctored ? "Proctored submission · " : ""}
                {VERDICT_LABELS[result.verdict]} · {result.passed}/{result.total} tests passed {result.kind === "run" ? "(sample tests)" : ""}
              </p>
              {result.message ? <p>{result.message}</p> : null}
              {result.cases?.length ? (
                <ul className={styles.cases}>
                  {result.cases.map((c, i) => (
                    <li key={i} data-ok={c.ok || undefined}>
                      <strong>
                        Sample {i + 1}: {c.ok ? "passed" : "failed"}
                      </strong>
                      {!c.ok ? <pre className={styles.pre}>{`Input:\n${c.input}\nExpected:\n${c.expected}${c.actual != null ? `\nGot:\n${c.actual}` : ""}`}</pre> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          {!proctored ? (
            <div className={styles.actions}>
              {!isLocal ? (
                <button type="button" className="btn btn-outline" onClick={() => evaluate("run")} disabled={Boolean(busy) || !judgeReady}>
                  {busy === "run" ? "Running…" : "Run sample tests"}
                </button>
              ) : null}
              <button type="button" className="btn btn-primary" onClick={() => evaluate("submit")} disabled={Boolean(busy) || !judgeReady}>
                {busy === "submit" ? "Submitting…" : "Submit"}
              </button>
            </div>
          ) : null}
          {!proctored ? <ProctorIntro judgeReady={judgeReady} onStart={startProctored} phase={proctor.phase} error={proctor.error?.where === "start" ? proctor.error.message : null} /> : null}
        </section>
      </div>
      {locked ? <PauseOverlay proctor={proctor} onCancelled={cancelled} /> : null}
    </div>
  );
}

function LocalOutput({ local, onRetry, language }) {
  if (local.phase !== "idle" && !local.cases?.length && !local.diagnostics) return null;
  if (local.phase === "idle" && !local.kind && !local.error) return null;

  const { error, diagnostics, cases = [], stopped, kind } = local;
  let head = null;
  let tone = "info";
  if (error) {
    tone = "error";
    head = error.kind === "unsupported" ? "This browser can't run it" : error.kind === "compile_timeout" ? "Compile time limit" : "The runner couldn't start";
  } else if (diagnostics) {
    tone = "error";
    head = language === "python" ? "Syntax error" : "Compile error";
  } else if (stopped) {
    tone = "warn";
    head = "Stopped";
  } else if (kind === "samples" && cases.length && local.phase === "idle") {
    const passed = cases.filter((c) => c.passed).length;
    tone = passed === cases.length ? "ok" : "error";
    head = `${passed}/${cases.length} sample tests passed`;
  } else if (kind === "custom" && cases[0]) {
    const c = cases[0];
    tone = c.status === "ok" ? "ok" : c.status === "runtime_error" ? "error" : "warn";
    head = c.status === "ok" ? `Finished in ${c.ms} ms` : STATUS_TEXT[c.status];
  }

  return (
    <div className={styles.output} data-tone={tone} role="region" aria-label="Output">
      <p className={styles.outputHead}>
        <span className={styles.localBadge}>Local practice</span> {head}
      </p>
      {error ? (
        <div className={styles.outputMsg}>
          <p>{error.message}</p>
          {error.kind !== "unsupported" ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
      {diagnostics ? (
        <ul className={styles.diagnostics}>
          {diagnostics.map((d, i) => (
            <li key={i}>
              {d.line ? (
                <strong>
                  Line {d.line}
                  {d.column ? `:${d.column}` : ""}
                </strong>
              ) : null}{" "}
              <span>{d.message}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {kind === "custom" && cases[0] ? <Streams c={cases[0]} /> : null}
      {kind === "samples" && cases.length ? (
        <ul className={styles.cases}>
          {cases.map((c) => (
            <li key={c.index} data-ok={c.passed || undefined}>
              <strong>
                Sample {c.index + 1}: {c.passed ? "passed" : c.status === "ok" ? "wrong output" : STATUS_TEXT[c.status].toLowerCase()}
              </strong>{" "}
              <span className={styles.ms}>{c.ms} ms</span>
              {!c.passed ? (
                <div className={styles.compare}>
                  <div>
                    <span>Expected</span>
                    <pre className={styles.pre}>{c.expected}</pre>
                  </div>
                  <div>
                    <span>Your output</span>
                    <pre className={styles.pre}>{c.stdout || " "}</pre>
                  </div>
                  {c.stderr ? (
                    <div className={styles.compareWide}>
                      <span>Errors</span>
                      <pre className={`${styles.pre} ${styles.stderr}`}>{c.stderr}</pre>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {stopped && !cases.length ? <p className={styles.outputMsg}>The run was stopped. Your code and input are unchanged.</p> : null}
    </div>
  );
}

function Streams({ c }) {
  return (
    <>
      <pre className={styles.pre} aria-label="Standard output">
        {c.stdout || (c.stderr ? "" : "(no output)")}
      </pre>
      {c.stderr ? (
        <pre className={`${styles.pre} ${styles.stderr}`} aria-label="Standard error">
          {c.stderr}
        </pre>
      ) : null}
    </>
  );
}
