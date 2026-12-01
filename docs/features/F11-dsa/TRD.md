# F11 — TRD

## Files
- `src/lib/shared/dsa-options.js`: languages, difficulties, limits, starter templates.
- `src/lib/server/dsa.js`:
  - Admin: `createProblem`, `updateProblem`, `setProblemStatus`, `adminProblems`, `getProblemForEdit`.
  - Members: `practiceList(user, filters)`, `getProblemView`, `saveDraft`, `submissions`, `recordSubmission`, `statusFor`.
- `src/lib/server/judge.js`: `judgeReady()` and `runOnJudge({language, code, tests, timeLimitMs}, {fetchImpl})`. It applies a timeout, validates the response with zod, and maps failures to `judge_error`.
- APIs:
  - `POST /api/admin/dsa`, `POST /api/admin/dsa/[id]` `{action: update|publish|archive}`
  - `POST /api/dsa/[id]` `{action: draft|run|submit, language, code}`
- Pages: `(app)/dsa/page.js`, `(app)/dsa/[id]/page.js`, `(admin)/admin/(shell)/dsa/{page,new,[id]}`.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `dsaProblems` | `{title, topic, difficulty, companies[], companiesLower[], statement, constraints, examples[{input,output,explanation}], languages[], timeLimitMs, sampleTests[{input,output}], hiddenTests[{input,output}], status, version, createdBy, createdAt, updatedAt}` | `{status, companiesLower}`, `{status, topic}` |
| `dsaDrafts` | `{problemId, userId, language, code, updatedAt}` | `{problemId, userId, language}` unique, `{userId}` |
| `dsaSubmissions` | `{problemId, userId, language, code, kind: run\|submit, verdict, passed, total, cases?[{input, expected, actual, ok}] (samples only), message, createdAt}` | `{userId, problemId, createdAt:-1}` |

## Judge contract (external, isolated)
- Request: `POST JUDGE_URL` with `Authorization: Bearer JUDGE_TOKEN` and body `{language, code, timeLimitMs, tests:[{input, expected}]}`.
- Expected response:
  - `{verdict: accepted|wrong_answer|runtime_error|time_limit|compile_error, results:[{ok, actual?}], message?}`
  - `results.length` must equal `tests.length`.
- Timeout: 20 s.
- Anything else → `judge_error`.
- For submit, the app sends sample + hidden tests and stores only `passed/total`; per-case details are kept only for samples.

## Checks
- Vitest:
  - schema (≥1 hidden test, languages)
  - admin create, read-only after publish
  - student view excludes `hiddenTests`
  - draft ownership + upsert
  - judge not configured → error with no submission recorded as accepted
  - judge with an injected fake `fetchImpl`: accepted, wrong answer, malformed → `judge_error`, timeout
  - submit stores only passed/total for hidden tests
  - status derivation
  - list filters and company tracks
- Manual: guards, build.

## Implementation notes
- **Code is never executed in the app.** `judge.js` only POSTs to `JUDGE_URL` when both judge variables are set. Without them, Run and Submit return 503 "code runner isn't configured", the draft is still saved, and no submission is recorded. The buttons are disabled with an explanatory notice. The admin DSA library also shows the missing-runner notice.
- A judge response must be internally consistent: "accepted" with any failing result is treated as `judge_error`.
- For submit, per-case details are stored only for sample tests. Hidden tests contribute only to `passed/total`.
- Company tracks are the distinct `companies` on **published** problems. Nothing is seeded. When two tags differ only by case, the first spelling is kept.
- The editor is a monospace textarea (Tab inserts 4 spaces). It autosaves 1.2 s after typing and on blur, per language. Starters are neutral stdin/stdout templates.
- Admin "Add DSA problem" on the overview and the "DSA library" nav entry are live. "Company DSA" is enabled in the student nav.

## In-browser IDE (2026-11-22)

### Runtime evaluation
| Option | Compiles source in browser | stdin / stdout | Licence for a commercial, self-hosted deployment | Decision |
|---|---|---|---|---|
| **Pyodide 314.0.8** (CPython 3.14 → WebAssembly) | n/a (interpreter) | `setStdin` / `setStdout` / `setStderr` | MPL-2.0. It can be self-hosted and redistributed from the npm package. | **Python runtime** |
| **teavm-javac** (OpenJDK `javac` + TeaVM, WasmGC). Build from teavm.org/playground, pinned by SHA-256, Last-Modified 2025-06-15. | Yes. `javac` diagnostics have line numbers; TeaVM then emits WebAssembly. | stdout and stderr via the `teavmConsole` imports. There is no stdin import, so a generated launcher calls `System.setIn(...)` with the input embedded. | The teavm-javac sources and TeaVM are Apache-2.0. `javac` is GPLv2 with the Classpath Exception. Self-hosting is allowed. | **Java runtime** |
| CheerpJ 4/5 (JVM in WebAssembly + `javac`) | Yes | Yes | The Community licence covers personal, educational and evaluation use only. Self-hosting or any business use needs a paid commercial licence, and the runtime is served from Leaning Technologies' CDN. | Rejected. It would need a licence plus a third-party CDN in the runner's network policy. |
| DoppioJVM | Java 8 only | Partial | MIT, but unmaintained and needs a JDK class library download | Rejected |

teavm-javac limits:
- It targets the TeaVM class library (a subset of the JDK). Reflection, class loading, threads and some `java.*` APIs are unavailable.
- It needs **WasmGC** (Chrome/Edge 119+, Firefox 120+, Safari 18.2+). Without it, the runner shows the unsupported-browser state.

### Architecture
- **Parent (Campus Pod page).** `src/lib/client/code-runner.js` creates a hidden `<iframe sandbox="allow-scripts" src="/code-runner">`.
  - `allow-same-origin` is deliberately absent, so the iframe has an opaque `null` origin: no cookies, no localStorage, no IndexedDB, and no same-origin API access.
  - Messages go out with `postMessage`. Replies are accepted only when `event.source` is the iframe and `event.origin === "null"`, and they are shape-checked.
- **Runner document.** `GET /code-runner` (`src/app/code-runner/route.js`) serves HTML with its own CSP. Its `'unsafe-eval'` and `'wasm-unsafe-eval'` are scoped to this route; the global CSP is unchanged and doesn't apply here.
  ```
  default-src 'none'; script-src <origin>/runtimes/ blob: 'unsafe-eval' 'wasm-unsafe-eval';
  worker-src blob:; connect-src <origin>/runtimes/; frame-ancestors <origin>; base-uri 'none'; form-action 'none'
  ```
  It also sends `X-Robots-Tag: noindex`, and robots disallows `/code-runner`.
- **Workers.** `public/runtimes/runner/*.js` run as Web Workers started from `blob:` URLs inside the sandbox, and they inherit the runner's CSP.
  - Browsers refuse to start a *module* worker from a `blob:null` URL. So each worker is a small classic bootstrap that queues early messages and dynamically `import()`s the real module from `/runtimes` (served with CORS); the module then drains the queue.
  - The bootstrap replaces `importScripts` with a function that always throws. That stops student code loading scripts with it, and Pyodide 314, which refuses classic workers, detects the worker as a module worker.
  - `python-worker.js`: Pyodide, with stdin from the input. stdout and stderr are streamed and capped.
  - `java-compiler-worker.js`: `javac` + TeaVM, kept warm between runs. It compiles `Main.java` plus a generated `CampusPodLauncher` whose inputs are embedded.
  - **Java compatibility layer.** The pinned TeaVM class library has no `System.setIn` and no `java.util.Scanner`, and its charset code doesn't build for Wasm GC (`@JSByRef` errors in `TByteBuffer`/`TCharBuffer`). To work around it:
    - In `Main.java`, `System.in` is rewritten to `CampusPodIO.IN`. Only code is rewritten (not strings or comments), and line/column positions are unchanged.
    - When Main uses them, UTF-8 versions of `Scanner`, `InputStreamReader`, `OutputStreamWriter` and `PrintWriter` are compiled into Main's package. A class in the same package takes precedence over `import java.util.*` / `java.io.*`. Exact imports and qualified names of those four are rewritten.
    - The launcher catches `Throwable` and prints `Exception in thread "main" …`.
    - WebAssembly traps are reported with their JVM names: array bounds → `ArrayIndexOutOfBoundsException`, null → `NullPointerException`, stack → `StackOverflowError`.
  - `java-run-worker.js`: instantiates the generated module and runs `main([index])` once per input.
- **Limits and Stop.**
  - A timeout or Stop calls `worker.terminate()`. The next run creates a fresh worker.
  - The parent keeps a watchdog (limit + 5 s). If the runner doesn't answer in time, the parent destroys and recreates the iframe.
- **Static runtime files.**
  - Pyodide files are copied from `node_modules/pyodide` into `public/runtimes/pyodide/314.0.8/`.
  - teavm-javac is vendored in `public/runtimes/teavm-javac/2025-06-15/`, with `MANIFEST.json` recording the SHA-256 and source of each file.
  - `npm run runtimes:check` verifies the hashes and runs before `build`.
  - `/runtimes/*` is served with `Access-Control-Allow-Origin: *` (the sandbox's null origin needs CORS) and a long immutable cache.
- **Results.**
  - Sample comparison ignores trailing whitespace on each line and trailing blank lines.
  - Nothing is POSTed for local runs. The draft autosave is unchanged.

## In-browser IDE verification (2026-11-22)

Setup:
- Production build (`npm run build` + `next start`).
- `JUDGE_URL` and `JUDGE_TOKEN` empty.
- An isolated in-memory MongoDB replica set: one test college, one test student, one published problem (Java/Python/C++, two sample tests, one hidden test). It was created for the run and discarded afterwards.
- The real UI was driven over the DevTools protocol: typed code and input, clicked Run locally / Run sample tests / Stop.

**Automated:** `npm test` passes 124/124. The new `tests/code-runner.test.js` covers:
- output comparison
- the runner's CSP: network and scripts limited to `/runtimes/`, `frame-ancestors` set to the app, no caching, noindex, a single script

**Browsers that passed every case below:** Google Chrome 157 (headless) and Microsoft Edge 158 (headless), Windows 11. WebAssembly GC was available in both.

| Case (both Python 3.14 / Pyodide 314.0.8 and Java via teavm-javac 2025-06-15) | Python | Java |
|---|---|---|
| Freshly typed code reads custom input `4 / 5 6 7 100` and prints `118` (stderr is shown separately) | ✅ | ✅ (`Scanner`) |
| The code is edited again and rerun with new input → `total: 38` | ✅ | ✅ (`BufferedReader` + `InputStreamReader`) |
| Run sample tests → 2/2 passed; wrong code → 0/2 with Expected / Your output | ✅ | ✅ |
| Syntax / compile error with line:column | ✅ `Line 1:8 SyntaxError: '(' was never closed` | ✅ `Line 4:30 ';' expected` |
| Runtime error | ✅ traceback pointing to `main.py` line 2 | ✅ `java.lang.ArrayIndexOutOfBoundsException` |
| Infinite loop + **Stop** | ✅ stopped in 4–76 ms | ✅ stopped in 56–121 ms |
| Editor stays responsive during the loop | ✅ main-thread lag 0 ms, typing works | ✅ |
| Next run after Stop starts clean | ✅ | ✅ |
| Infinite loop with no Stop → "Time limit: stopped after 10 s", then a clean run | ✅ | ✅ |
| `public class Solution` | n/a | ✅ javac file-name error |
| Student code tries the app API, an external site and `document.cookie` | ✅ all blocked (CSP `connect-src`; no DOM in the worker) | n/a (TeaVM has no network API) |

**Network audit.** Requests from the page, the sandbox iframe and every worker were recorded:
- The only non-GET request was `POST /api/dsa/[id]`, the existing draft autosave.
- No request carried the custom input.
- Sandbox requests sent no cookies.
- The only non-Campus Pod URL was the test's own deliberate `example.com` attempt, which CSP blocked.
- Runtime files loaded only from `/runtimes/pyodide/314.0.8/`, `/runtimes/teavm-javac/2025-06-15/` and `/runtimes/runner/`.

**Layout.** At 1280 and 375 px there is no horizontal overflow. Tab from Custom input reaches **Run locally** with the shared 3 px focus ring. On mobile the local action buttons are full width.

**Bugs found and fixed during verification:**
1. Module workers can't start from `blob:null`; switched to a classic bootstrap with `import()`.
2. Pyodide rejected the classic bootstrap; `importScripts` is now disabled in the bootstrap.
3. A cancelled run's timer could kill the next run's loading interpreter after Stop (seen in Chrome). Timeouts now terminate only their own worker.
4. The compiler's diagnostic registration has no `destroy()`; it's now registered once.

**Known limits (Java Local practice only; the judge runs full Java):**
- Not available: `String.getBytes` / `new String(bytes)`, `System.out.write`, `printf`/`String.format` with `%n` or decimals, `Throwable.getMessage()`, `getClass()`, `System.exit`, `Integer::sum`. Students get a "this API isn't available in the in-browser runtime" hint.
- Array-bounds and null errors are WebAssembly traps, so Java code can't catch them.
- The first Java compile takes about 9 s in the sandbox (2 s afterwards). The first Python run downloads the runtime (about 9–15 s cold).

**Not tested:**
- Firefox and Safari aren't installed on this machine. Both need WebAssembly GC for Java (Firefox 120+, Safari 18.2+); without it the runner shows the unsupported-browser message.
- Claude's in-app browser pane refuses every network request from `null`-origin frames, so Local practice can't load there. Stock Chrome and Edge behave correctly.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 92/92. The new `tests/dsa.test.js` covers:
  - schema: at least one hidden test required, languages validated, companies deduplicated keeping the first spelling
  - published problems are locked
  - **no hidden-test leakage** in the list or problem view
  - tracks only from published problems; company, topic, difficulty and per-member status filters
  - drafts are per member and language, and a disallowed language is rejected
  - **judge not configured → 503 and nothing recorded, but the draft is saved**
  - with a test-only fake judge:
    - accepted stores only sample cases
    - "run" sends sample tests only and "submit" sends sample + hidden
    - status goes new → in progress → solved
  - malformed, short, inconsistent, HTTP-error and timeout judge responses → `judge_error`; missing configuration → "isn't configured"
- Production build against the live database ✅:
  - `/dsa*` and `/admin/dsa*` redirect to login when signed out.
  - The DSA APIs return 401 without a session, 400 for a disallowed language, and 403 cross-origin.
  - `robots.txt` disallows `/dsa`.
- **Pending**:
  - The signed-in visual check at 1280 and 375 px.
  - A live judge run, which needs an isolated runner service plus `JUDGE_URL` and `JUDGE_TOKEN`.

## Company-tagged problem set (2026-11-22)

Owner decision: import and publish directly. The exception is recorded in `CLAUDE.md` and `AGENTS.md`.

- **Research.**
  - `data/research/company-dsa/` holds 16,922 company → question pairs across 423 companies and 3,396 questions.
  - The source is [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems), cross-checked against [snehasishroy/leetcode-companywise-interview-questions](https://github.com/snehasishroy/leetcode-companywise-interview-questions); 91% of pairs appear in both.
  - Both are scrapes of LeetCode's self-reported company tags. Neither has a licence, so only titles, links and tags are kept.
- **Problem set.**
  - 150 original problems are defined in `scripts/dsa/problems/` and built into `data/dsa/problems.json` (see `data/dsa/README.md`).
  - Topics: 16 dynamic programming, 14 stack, 11 each graphs and two pointers, 10 each binary search and strings, and so on. Difficulty: 26 easy, 98 medium, 26 hard.
  - Tags cover 120 companies.
- **Commands.** `npm run dsa:verify` runs every check. `npm run dsa:import [-- --apply]` validates, then inserts problems as published, keyed by a unique `importKey` (index `dsa_import_key`, also added to `ensureIndexes`).
- **UI.**
  - `/dsa` shows the 10 busiest companies as chips, plus a "More companies" picker with problem counts.
  - A note explains that companies are community reports, not confirmed by the companies, and that statements are Campus Pod originals.
  - The preview shows "Reported in interviews at: …", and the solve page labels its company chips "Reported at".
  - `practiceList` returns `topTracks` ([{name, count}], busiest first). The list is ordered by `createdAt` then `_id`, so the import order (most widely reported first) is kept.
- **Verification.**
  - `npm run dsa:verify` passed: 150 problems and 2,233 hidden tests. Every brute-force cross-check agreed, every example output matches its explanation, and the largest test is 19,989 characters.
  - The dry run reported 150 to import and 0 conflicts; `--apply` imported 150. The live database has 150 published problems and 120 companies, with the `dsa_import_key` index present.
  - The `/dsa` query run read-only on live data lists 150 problems. The busiest tracks are Amazon (143), Google (139), Bloomberg (102), Microsoft (102), Meta (77), Infosys (28), TCS (23), Apple (22), Ola Cabs (19) and TikTok (12).
  - `npm test` passes 124/124; `tests/dsa.test.js` now covers `topTracks` counts.
  - **Not yet viewed signed in in a browser:** the browser pane has no session for the owner account.


## Proctored Mode (2026-11-23)

### Data
| Collection | Shape | Indexes |
|---|---|---|
| `dsaAttempts` | `{problemId, userId, language, status: active\|paused\|submitted\|cancelled, open?: true (only while active/paused), startedAt, endedAt?, events:[{type, reason?, at}], counts:{pauses, fullscreenExits, hidden}, submitting, submitKey?, submitStartedAt?, submissionId?, result?}` | `{userId, problemId}` unique partial `{open:true}` (`dsa_attempt_open`), `{userId, startedAt:-1}` |
| `dsaSubmissions` | adds `attemptId` and `proctored: true` on proctored submits | — |

Event types: `start`, `pause` (reason `fullscreen_exit` / `hidden` / `reload`), `resume`, `submit`, `submit_failed`, `cancel`. The events array is capped at the last 500.

### Server (`src/lib/server/dsa-attempts.js`)
- **`startAttempt`:**
  - Checks that the problem is published, the language is allowed, and the judge is ready (otherwise 503).
  - Inserts with `open:true`. The unique partial index means a concurrent or second start returns the existing open attempt.
- **`attemptEvent(op)`:** each operation is a conditional update on `{_id, userId, problemId, status}`:
  - `pause`: active → paused.
  - `resume`: paused → active.
  - `cancel`: active or paused → cancelled, and unsets `open`.
  - Repeating `pause` while paused (or `resume` while active) is a no-op, so nothing is duplicated.
  - A foreign or unknown attempt → 404. An ended attempt → 409.
- **`submitAttempt`:**
  - Ownership plus `status:"active"`. A paused attempt → 409 `attempt_paused`.
  - Idempotent on `submitKey`: the same key after a judged submit returns the stored result.
  - Lock: `findOneAndUpdate({status:"active", submitting ≠ true or older than 60 s}) → submitting:true`. A concurrent submit gets 409 `submit_in_progress`.
  - Then the existing `evaluate(kind:"submit")` runs against the trusted judge, with `{attemptId, proctored:true}` on the submission.
  - On `judge_error` or 503: the lock is released, `submit_failed` is pushed, and the attempt stays active, so the student can retry.
  - Otherwise the attempt becomes `submitted` (with `open` unset) and stores `submissionId` and `result`.
- **API:** `POST /api/dsa/[id]` extends the zod discriminated union:
  - `{action:"attempt", op: start|pause|resume|cancel, attemptId?, language?, reason?}`
  - `{action:"submit", language, code, attemptId?, submitKey?}`. `attemptId` and `submitKey` must come together.
- **Rate limits:**
  - Attempt events: 120 per 10 min per user.
  - Starts: 10 per hour.
  - Submits use the existing run limit.
- **Page:** `getProblemView` returns the caller's open attempt, if there is one, so a reload resumes as paused.

### Client (`src/components/dsa/ProctoredAttempt.jsx`, used by `CodeWorkspace`)
- **Start:**
  - `requestFullscreen()` (or `webkitRequestFullscreen`) on the proctored container, called synchronously in the click handler.
  - The start request is sent only after fullscreen succeeds; any failure leaves the attempt unstarted.
- **While the attempt is open:**
  - A fixed full-viewport layer covers the page, in or out of fullscreen.
  - Clipboard blocking: `copy`, `cut`, `paste`, `drop`, `dragover`, `contextmenu` and `beforeinput` (types `insertFromPaste`, `insertFromDrop`, `insertFromYank`, `deleteByCut`) are prevented on the container.
- **Pausing:**
  - Triggered by `fullscreenchange` (or `webkitfullscreenchange`) without the container as the fullscreen element, or by `visibilitychange` to hidden.
  - A ref guards the episode so the pause is sent once, and the editor becomes `readOnly`.
- **Resume:**
  - Requests fullscreen, waits for the fullscreen element and `visibilityState === "visible"`, then posts `resume`.
  - Editing re-enables only after the server acknowledges.
- **Submit:**
  - The `submitKey` is created per submit attempt and reused only after a network failure (status 0).
  - The button is disabled while the request is in flight.
- **Exit:** `document.exitFullscreen()` runs after a judged submission or a confirmed cancel; an intentional exit doesn't pause.

### Browser limits
- Fullscreen can always be left with Escape or browser UI. That's why it pauses instead of being blocked.
- OS-level actions aren't detected: screenshots, a second device, and window switching that changes neither fullscreen nor visibility.
- Clipboard restrictions cover the workspace only. Browser menu Paste and drag-and-drop go through the same blocked events; DevTools and extensions are out of scope.
- iPhone Safari has no element fullscreen, so the unsupported path applies there.


### Files
- `src/lib/server/dsa-attempts.js`: the attempt server logic (new).
- `src/lib/server/dsa.js`: `evaluate` accepts `opts.extra`, which records `attemptId` and `proctored` on the submission.
- `src/lib/server/schemas.js`: `dsaStudentSchema` is now a discriminated union.
- `src/lib/server/indexes.js`: the attempt indexes.
- `src/app/api/dsa/[id]/route.js`: the attempt actions, the proctored submit, and rate limits.
- `src/components/dsa/ProctoredAttempt.jsx`: the client side (new).
  - `useProctor`, `ProctorIntro`, `ProblemPanel`, `PauseOverlay`, `CancelConfirm`.
- `src/components/dsa/CodeWorkspace.jsx`: the shell, the proctor bar, the read-only editor when paused, and the trimmed proctored layout.
- `src/components/dsa/dsa.module.scss`: the proctor styles.
- `src/app/(app)/dsa/[id]/page.js`: passes the problem and the caller's open attempt.
- `tests/dsa-attempts.test.js`: the attempt tests (new).

### Changes made during verification
- **Fullscreen timeout (5 s).** In the Claude desktop browser pane (Electron), `requestFullscreen()` never settles.
  - Without a timeout the button stayed on "Starting…" forever.
  - Now a pending request counts as refused after 5 s, and the attempt stays unstarted.
  - If the browser grants fullscreen late, it's undone.
- **Background inert while an attempt is open.** Out of fullscreen (paused), the app header and sidebar behind the fixed layer could still be reached with Tab.
  - Now every sibling up the ancestor chain is `inert` while an attempt is open.
  - While paused, the proctor bar and body are also `inert`, so focus stays in the pause dialog.
  - Everything is restored when the attempt ends.

## Proctored Mode verification (2026-11-23)

### Automated
- `tests/dsa-attempts.test.js` (8 tests) uses an in-memory MongoDB and a fake judge that exists only in the test. It covers:
  - schema
  - no judge → 503 and nothing stored
  - 5 concurrent starts → 1 attempt
  - pause, resume and cancel transitions, with a repeat pause in the same episode as a no-op and the event order and counts checked
  - foreign-owner and foreign-problem actions → 404
  - cancel while paused
  - submit when paused → 409, and when foreign → 404
  - judged submit → `submitted`, with a replay for the same key and 409 for a new key
  - 5 concurrent submits → 1 judge call and 1 submission, the others `submit_in_progress`
  - a judge 502 or unconfigured judge → attempt still active, draft kept, retry succeeds, and events `start, submit_failed, submit_failed, submit`
- `npm test`: 142/142 pass.
- `npm run build`: compiles cleanly.

### Desktop browser (Chrome 157, visible window, Windows 11)
- **Setup:**
  - The production build ran against an isolated in-memory database with one test-only student and one problem.
  - A test-only judge stub ran on `127.0.0.1`. It never runs code: code containing `JUDGE_DOWN` gets HTTP 502, anything else gets every test passed.
  - Chrome was driven by the DevTools protocol with real mouse and keyboard input events.
  - The owner approved the visible fullscreen window.
- **Results:** 29 scripted checks, 28 passed. The one FAIL was a cross-run counting bug in the check itself (not the app); the server records show one accepted submission per attempt.

| Check | Result |
|---|---|
| Unsupported fullscreen (`fullscreenEnabled` and `webkitFullscreenEnabled` both false) | Message shown "This browser can't open fullscreen here…", no attempt stored |
| Start | Real click → fullscreen on the proctored shell. The bar reads "Proctored attempt · In progress · Cancel attempt · Submit". |
| Layout | Problem panel open with the example. Editor 946 px wide vs panel 510 px. Collapsing the panel gives the editor 1470 px. Custom input and "Run locally" are hidden; only the shell is fullscreen. |
| Typing, select-all, undo, Tab indent | Work |
| Shift+Tab | Leaves the editor (focus moves to the language select), so there's no keyboard trap |
| Ctrl+V | Paste event prevented; the editor is unchanged although the clipboard held text |
| Ctrl+C / Ctrl+X | Prevented; the clipboard is not overwritten and the text is kept |
| Right-click | Context menu prevented |
| Drop | Drop prevented; no text inserted |
| Notice | "Copy, paste and drag-and-drop are turned off during a proctored attempt." |
| Escape (real OS key sent to the Chrome window) | Fullscreen exits. Editing pauses, the editor becomes read-only, and focus moves to "Resume fullscreen". One `pause:fullscreen_exit` event. |
| Typing while paused | Ignored; the code is unchanged |
| Resume fullscreen | Fullscreen restored, editing back on, the code is identical |
| Switch tabs (new tab opened in the same window) | Pauses. Chrome leaves fullscreen first, and the following `visibilitychange` is folded into the same episode, so only one event is recorded. |
| Reload with an open attempt | Opens paused: "This attempt was interrupted…". No extra event, because the attempt was already paused. |
| Keyboard-only cancel while paused | Tab reaches "Cancel attempt", then Enter. The confirmation focuses "Keep working"; Shift+Tab reaches "Yes, cancel", then Enter. The attempt is `cancelled`, the notice shows, and no `inert` is left behind. |
| Background while paused | The app header and sidebar are inert; Tab cycles through the dialog's buttons only, then on to the browser. |
| Failed submission (judge 502) | Error "The code runner returned 502… Your code is kept; submit again when ready." Still fullscreen, code unchanged, attempt active, `submit_failed:judge_error` recorded. |
| Retry, then a rapid double-click on Submit | One judge call, one accepted proctored submission. Fullscreen ends, and "Proctored submission · Accepted" shows. |
| Events stored | `start, submit_failed:judge_error, submit` for the submitted attempt, and `start, pause:fullscreen_exit, resume, pause:fullscreen_exit, cancel` for the cancelled one |

### Other browsers and environments
- **Claude desktop browser pane (Electron):** `requestFullscreen()` stays pending. After 5 s the page shows "Fullscreen was blocked, so the attempt didn't start…", and no attempt is stored. This is the hung-request path.
- **Headless Chrome:** refuses with "not granted", which takes the same unstarted path. Device-metrics emulation through DevTools also blocks fullscreen, so the run used the real window size.
- **Live server (`:3000`):** health is ok and the judge is unconfigured. An unauthenticated attempt start → 401.
- **Live database:** nothing was written to it. The judge-unavailable state (notice plus disabled Start) wasn't viewed signed in, because the pane has no live session; its server side is covered by the 503 test.

### Browser limits and verification gaps
- **Escape through DevTools.** CDP key events don't reach Chrome's own Escape handler, so the scripted run left fullscreen with `document.exitFullscreen()`, the same `fullscreenchange` path. A separate OS-level Esc keystroke confirmed the real key.
- **Not run:** Firefox and Safari. On Safari the `webkit` prefix code is in place but untested. iPhone Safari has no element fullscreen, so it takes the unsupported path.
- **Not detected:** OS-level actions (screenshots, a second device, switching apps in a way that changes neither fullscreen nor tab visibility).
- **Not proof:** the events are reported by the browser and are stored only as review signals.
- **No real judge:** proctored submits weren't run against a real judge, because `JUDGE_URL` isn't configured. The stub only checks the app side of the contract.
