"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { postJson } from "@/lib/client/api";
import { Icon } from "@/components/admin/icons";
import styles from "./dsa.module.scss";

/** Insert types that bring text from outside the editor (clipboard, drag, kill-ring). */
const BLOCKED_INPUT = new Set(["insertFromPaste", "insertFromPasteAsQuotation", "insertFromDrop", "insertFromYank", "deleteByCut", "deleteByDrag"]);

const fsElement = () => (typeof document === "undefined" ? null : document.fullscreenElement || document.webkitFullscreenElement || null);
const fsSupported = (el) => Boolean(el && (el.requestFullscreen || el.webkitRequestFullscreen) && (document.fullscreenEnabled || document.webkitFullscreenEnabled));

const FS_TIMEOUT_MS = 5000;

/**
 * Request fullscreen, but never wait forever: some embedded browsers and policies
 * leave the promise pending. After the timeout it counts as refused, and a late
 * grant is undone so the page isn't stuck in fullscreen without an attempt.
 */
function requestFs(el) {
  const fn = el.requestFullscreen || el.webkitRequestFullscreen;
  let timedOut = false;
  let request;
  try {
    request = Promise.resolve(fn.call(el, { navigationUI: "hide" }));
  } catch (e) {
    return Promise.reject(e);
  }
  request.then(
    () => {
      if (timedOut) void exitFs();
    },
    () => {},
  );
  const timeout = new Promise((_, reject) =>
    setTimeout(() => {
      timedOut = true;
      reject(new Error("fullscreen timeout"));
    }, FS_TIMEOUT_MS),
  );
  return Promise.race([request, timeout]);
}

function exitFs() {
  if (!fsElement()) return Promise.resolve();
  const fn = document.exitFullscreen || document.webkitExitFullscreen;
  return Promise.resolve(fn?.call(document)).catch(() => {});
}

function newKey() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Proctored attempt state machine (client side). The server is the record:
 * start/pause/resume/cancel/submit go through POST /api/dsa/[id] {action:"attempt"|"submit"}.
 * Browser events are signals for review; nothing here is trusted for ranking.
 */
export function useProctor({ problemId, initialAttempt, shellRef, editorRef, language }) {
  const [attempt, setAttempt] = useState(() => (initialAttempt ? { id: initialAttempt.id, paused: true, reason: "reload" } : null));
  const [phase, setPhase] = useState("idle"); // idle | starting | resuming | submitting | cancelling
  const [error, setError] = useState(null); // start / resume / submit / cancel failures
  const [blockedNote, setBlockedNote] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const paused = useRef(Boolean(initialAttempt));
  const ending = useRef(false);
  const submitKey = useRef(null);
  const noteTimer = useRef(null);
  const active = Boolean(attempt);

  const send = useCallback((body) => postJson(`/api/dsa/${problemId}`, { action: "attempt", ...body }), [problemId]);

  // A reload mid-attempt: show it paused, and record that once if the server still had it active.
  useEffect(() => {
    if (initialAttempt?.status === "active") void send({ op: "pause", attemptId: initialAttempt.id, reason: "reload" });
  }, [initialAttempt, send]);

  const pause = useCallback(
    (reason) => {
      if (!attempt || paused.current || ending.current) return;
      paused.current = true; // editing stops before the request goes out
      setConfirmCancel(false);
      setAttempt((a) => (a ? { ...a, paused: true, reason } : a));
      void send({ op: "pause", attemptId: attempt.id, reason });
    },
    [attempt, send],
  );

  // Fullscreen exit (Escape, browser UI) and tab hiding pause editing.
  useEffect(() => {
    if (!active) return undefined;
    const onFs = () => {
      if (fsElement() !== shellRef.current) pause("fullscreen_exit");
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") pause("hidden");
    };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [active, pause, shellRef]);

  // Clipboard, drag-and-drop and context menu are off inside the workspace while an attempt is open.
  useEffect(() => {
    const el = shellRef.current;
    if (!active || !el) return undefined;
    const note = () => {
      setBlockedNote("Copy, paste and drag-and-drop are turned off during a proctored attempt.");
      clearTimeout(noteTimer.current);
      noteTimer.current = setTimeout(() => setBlockedNote(""), 3500);
    };
    const block = (e) => {
      e.preventDefault();
      note();
    };
    const blockQuiet = (e) => e.preventDefault();
    const beforeInput = (e) => {
      if (BLOCKED_INPUT.has(e.inputType)) block(e);
    };
    const types = ["copy", "cut", "paste", "drop", "contextmenu", "dragstart"];
    for (const t of types) el.addEventListener(t, block, true);
    el.addEventListener("dragover", blockQuiet, true);
    el.addEventListener("beforeinput", beforeInput, true);
    return () => {
      for (const t of types) el.removeEventListener(t, block, true);
      el.removeEventListener("dragover", blockQuiet, true);
      el.removeEventListener("beforeinput", beforeInput, true);
      clearTimeout(noteTimer.current);
    };
  }, [active, shellRef]);

  // Out of fullscreen (paused) the page behind the attempt layer must not be reachable by keyboard.
  useEffect(() => {
    const el = shellRef.current;
    if (!active || !el) return undefined;
    const made = [];
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      for (const sib of node.parentElement?.children || []) {
        if (sib !== node && !sib.inert) {
          sib.inert = true;
          made.push(sib);
        }
      }
    }
    return () => made.forEach((n) => (n.inert = false));
  }, [active, shellRef]);

  // Leaving the page with an open attempt warns first (the attempt itself stays open on the server).
  useEffect(() => {
    if (!active) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);

  const focusEditor = () => requestAnimationFrame(() => editorRef.current?.focus());

  /** Must run synchronously inside the click handler so the browser allows fullscreen. */
  function start() {
    setError(null);
    const el = shellRef.current;
    if (!fsSupported(el)) {
      setError({ where: "start", message: "This browser can't open fullscreen here, so a proctored attempt can't start. Try a desktop browser such as Chrome, Edge or Firefox." });
      return;
    }
    setPhase("starting");
    requestFs(el)
      .then(async () => {
        if (fsElement() !== el) throw new Error("not fullscreen");
        const res = await send({ op: "start", language });
        if (!res.ok) {
          await exitFs();
          setError({ where: "start", message: res.message });
          return;
        }
        paused.current = false;
        ending.current = false;
        submitKey.current = null;
        setAttempt({ id: res.data.attempt.id, paused: false, reason: null });
        // An attempt that was already open (another tab) starts paused until resumed here.
        if (res.data.attempt.status === "paused") {
          paused.current = true;
          setAttempt({ id: res.data.attempt.id, paused: true, reason: "reload" });
        } else focusEditor();
      })
      .catch(() => {
        setError({ where: "start", message: "Fullscreen was blocked, so the attempt didn't start. Allow fullscreen for this site and try again." });
      })
      .finally(() => setPhase("idle"));
  }

  function resume() {
    if (!attempt) return;
    setError(null);
    const el = shellRef.current;
    if (!fsSupported(el)) {
      setError({ where: "resume", message: "This browser can't return to fullscreen. Cancel the attempt, or switch to a desktop browser." });
      return;
    }
    setPhase("resuming");
    const already = fsElement() === el ? Promise.resolve() : requestFs(el);
    already
      .then(async () => {
        if (fsElement() !== el || document.visibilityState !== "visible") throw new Error("not ready");
        const res = await send({ op: "resume", attemptId: attempt.id });
        if (!res.ok) {
          setError({ where: "resume", message: res.message });
          if (res.code === "attempt_ended" || res.code === "attempt_not_found") end();
          return;
        }
        paused.current = false;
        setAttempt((a) => (a ? { ...a, paused: false, reason: null } : a));
        focusEditor();
      })
      .catch(() => setError({ where: "resume", message: "Fullscreen didn't open, so editing stays paused. Try again or cancel the attempt." }))
      .finally(() => setPhase("idle"));
  }

  function end() {
    ending.current = true;
    paused.current = false;
    setConfirmCancel(false);
    setAttempt(null);
    void exitFs();
  }

  async function cancel() {
    if (!attempt) return;
    setPhase("cancelling");
    setError(null);
    const res = await send({ op: "cancel", attemptId: attempt.id });
    setPhase("idle");
    if (res.ok || res.code === "attempt_ended" || res.code === "attempt_not_found") {
      end();
      return "cancelled";
    }
    setError({ where: "cancel", message: res.message });
    return null;
  }

  /** Proctored submit through the trusted judge. Returns the judged result, or null if it must be retried. */
  async function submit(code) {
    if (!attempt || paused.current || phase === "submitting") return null;
    setError(null);
    submitKey.current ||= newKey();
    setPhase("submitting");
    const res = await postJson(`/api/dsa/${problemId}`, { action: "submit", language, code, attemptId: attempt.id, submitKey: submitKey.current });
    setPhase("idle");
    if (res.ok && res.data.verdict !== "judge_error") {
      end();
      return res.data;
    }
    if (res.ok) {
      // Judge failure: the attempt is still open; next click is a fresh try.
      submitKey.current = null;
      setError({ where: "submit", message: `${res.data.message || "The judge couldn't check this submission."} Your code is kept; submit again when ready.` });
      return null;
    }
    if (res.status === 0) {
      setError({ where: "submit", message: "You appear to be offline. Your code is kept. Submitting again is safe: it won't create a duplicate." });
      return null; // keep the same key: a retry replays a result that may have landed
    }
    if (res.code === "attempt_paused") {
      paused.current = false;
      pause("fullscreen_exit");
    }
    if (res.code === "attempt_ended" || res.code === "attempt_not_found") end();
    if (res.code !== "submit_in_progress") submitKey.current = null;
    setError({ where: "submit", message: `${res.message} Your code is kept.` });
    return null;
  }

  return {
    attempt,
    active,
    paused: Boolean(attempt?.paused),
    reason: attempt?.reason,
    phase,
    error,
    blockedNote,
    confirmCancel,
    setConfirmCancel,
    start,
    resume,
    cancel,
    submit,
  };
}

export function ProctorIntro({ judgeReady, onStart, phase, error, supportedHint }) {
  return (
    <section className={styles.proctorIntro} aria-labelledby="proctor-intro">
      <div className={styles.proctorIntroHead}>
        <Icon name="lock" size={20} />
        <h2 id="proctor-intro" className={styles.localTitle}>
          Proctored attempt
        </h2>
        <span className={styles.localTag}>Ranked</span>
      </div>
      <ul className={styles.proctorRules}>
        <li>The attempt opens in fullscreen with the problem and your editor.</li>
        <li>Leaving fullscreen (including Esc) or switching tabs pauses editing until you resume fullscreen.</li>
        <li>Copy, paste, drag-and-drop and right-click are off inside the attempt. Pauses are recorded for review.</li>
        <li>You submit once per attempt. Your code is saved as a draft throughout.</li>
      </ul>
      {!judgeReady ? (
        <p className={styles.notice} role="status">
          <Icon name="clock" size={18} /> Proctored attempts are ranked by the judge, which isn&apos;t configured yet, so they can&apos;t start. Local practice still works.
        </p>
      ) : null}
      {supportedHint ? <p className={styles.localNote}>{supportedHint}</p> : null}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      <div>
        <button type="button" className="btn btn-primary" onClick={onStart} disabled={!judgeReady || phase === "starting"}>
          <Icon name="lock" size={18} /> {phase === "starting" ? "Starting…" : "Start proctored attempt"}
        </button>
      </div>
    </section>
  );
}

export function ProblemPanel({ problem }) {
  return (
    <details className={styles.proctorProblem} open>
      <summary>
        <span>Problem</span>
        <span className={styles.proctorProblemTitle}>{problem.title}</span>
      </summary>
      <div className={styles.proctorProblemBody}>
        <p className={styles.statement}>{problem.statement}</p>
        {problem.examples.map((ex, i) => (
          <section key={i} aria-label={`Example ${i + 1}`}>
            <h3 className={styles.h3}>Example {problem.examples.length > 1 ? i + 1 : ""}</h3>
            <dl className={styles.example}>
              <dt>Input:</dt>
              <dd>
                <pre className={styles.inlinePre}>{ex.input}</pre>
              </dd>
              <dt>Output:</dt>
              <dd>
                <pre className={styles.inlinePre}>{ex.output}</pre>
              </dd>
            </dl>
            {ex.explanation ? (
              <p>
                <strong>Explanation:</strong> {ex.explanation}
              </p>
            ) : null}
          </section>
        ))}
        {problem.constraints ? (
          <>
            <h3 className={styles.h3}>Constraints</h3>
            <pre className={styles.pre}>{problem.constraints}</pre>
          </>
        ) : null}
        <p className={styles.muted}>Time limit: {problem.timeLimitMs / 1000}s · Read from standard input, write to standard output.</p>
      </div>
    </details>
  );
}

export function PauseOverlay({ proctor, onCancelled }) {
  const resumeRef = useRef(null);
  const { reason, phase, error } = proctor;
  useEffect(() => {
    resumeRef.current?.focus();
  }, []);
  const why = reason === "hidden" ? "You switched tabs or windows." : reason === "reload" ? "This attempt was interrupted (the page was reloaded or opened elsewhere)." : "Fullscreen was closed.";
  return (
    <div className={styles.pauseLayer}>
      <div className={styles.pauseCard} role="alertdialog" aria-modal="true" aria-labelledby="pause-title" aria-describedby="pause-body">
        <h2 id="pause-title" className={styles.pauseTitle}>
          Editing paused
        </h2>
        <p id="pause-body">
          {why} Your code is safe. Resume fullscreen to keep working, or cancel the attempt. This pause is recorded for review.
        </p>
        {error && (error.where === "resume" || error.where === "cancel") ? (
          <p className="field-error" role="alert">
            {error.message}
          </p>
        ) : null}
        {proctor.confirmCancel ? (
          <CancelConfirm proctor={proctor} onCancelled={onCancelled} />
        ) : (
          <div className={styles.pauseActions}>
            <button ref={resumeRef} type="button" className="btn btn-primary" onClick={proctor.resume} disabled={phase === "resuming"}>
              {phase === "resuming" ? "Resuming…" : "Resume fullscreen"}
            </button>
            <button type="button" className={`btn ${styles.stopBtn}`} onClick={() => proctor.setConfirmCancel(true)}>
              Cancel attempt
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function CancelConfirm({ proctor, onCancelled }) {
  const noRef = useRef(null);
  useEffect(() => {
    noRef.current?.focus();
  }, []);
  return (
    <div className={styles.cancelConfirm} role="group" aria-label="Confirm cancel">
      <span>Cancel this attempt? Your code stays as a draft; nothing is submitted.</span>
      <button
        type="button"
        className={`btn btn-sm ${styles.stopBtn}`}
        disabled={proctor.phase === "cancelling"}
        onClick={async () => {
          const r = await proctor.cancel();
          if (r) onCancelled?.();
        }}
      >
        {proctor.phase === "cancelling" ? "Cancelling…" : "Yes, cancel"}
      </button>
      <button ref={noRef} type="button" className="btn btn-outline btn-sm" onClick={() => proctor.setConfirmCancel(false)}>
        Keep working
      </button>
    </div>
  );
}
