# F11 Company DSA practice + judge boundary — PRD

References:
- S12: Company DSA practice, with company track tabs, the Topic / Difficulty / Status filters, the exercise table, and the problem preview with Language and "Continue solving".
- S18: "Add DSA problem".

Company names, problems and statuses in the screenshot are layout only. No problems or companies are seeded.

## Users
- Admins author problems in the **DSA library**.
- Signed-in members practise.

## Scope
1. **Admin DSA library** (`/admin/dsa`):
   - Fields:
     - title, topic, difficulty (Easy / Medium / Hard)
     - company tags (free text, up to 6)
     - statement, constraints
     - 1–3 worked examples (input, output, explanation)
     - allowed languages (Java, Python, C++, JavaScript)
     - time limit
     - **sample tests** (shown to students) and **hidden tests** (never sent to the browser)
   - Lifecycle: Draft → Published → Archived. Published problems are read-only.
2. **Practice** (`/dsa`, S12):
   - Company track tabs are built from the companies on published problems. They only appear when such problems exist.
   - Filters: Topic, Difficulty, and Status (New / In progress / Solved, per member).
   - The exercise table: #, Exercise, Topic, Difficulty, Status.
   - The right-hand preview: title, tags, problem, first example and explanation, a Language picker, and **Start / Continue solving**.
3. **Solve** (`/dsa/[id]`):
   - The full statement and examples, plus a code editor (monospace textarea; Tab inserts spaces).
   - Code autosaves as a draft per language.
   - **Run sample tests** and **Submit** go through the isolated judge.
   - Submission history shows each verdict and passed/total.
4. **Judge boundary.** Code is never executed inside this app. It's sent to an external, isolated runner at `JUDGE_URL` using `JUDGE_TOKEN`.
   - Until both are configured, Run and Submit say the **code runner isn't configured** and your draft is saved. There are **no fake verdicts**.

## Rules
- Hidden test inputs and outputs never leave the server. Responses to students carry only the verdict and the passed/total count, plus per-case details for **sample** tests.
- Submissions: 20 per 10 minutes per member. Code is limited to 64 KB.
- Status per member:
  - **Solved** if any submission was Accepted.
  - **In progress** if there's a draft or any submission.
  - **New** otherwise.
- Judge failures (network, timeout, a response in the wrong shape) give a `judge_error` verdict with an honest message. They never count as Accepted.

## Acceptance criteria
- AC1: Admin-only authoring. A session is required to practise. Drafts and submissions belong only to their owner.
- AC2: Without the judge: 503-style "not configured" for Run/Submit, drafts still save, nothing is executed. Without a database: unavailable states.
- AC3: No hidden-test leakage, covered by tests.
- AC4: The judge response is validated with zod. Timeouts are enforced.
- AC5: Empty states (no problems yet), no seeded companies.
- AC6: Matches S12 at 1280 px, works at 375 px, and is `noindex`.

## Update 2026-11-22: in-browser IDE for Java and Python (Local practice)

### Scope
- On `/dsa/[id]`, for **Java and Python** when the problem allows them:
  - **Run locally**, **Stop**, a **Custom input** field, an **Output** panel (stdout and stderr), and **Run sample tests**, which compare against the published sample outputs.
- Everything runs **in the student's browser**:
  - Python 3 via Pyodide.
  - Java via OpenJDK `javac` + TeaVM, compiled to WebAssembly in the browser (teavm-javac).
  - It needs no judge, no remote execution API, and nothing installed on the student's device. Runtime files load on demand from Campus Pod's own static hosting, version-pinned.
- Every browser result is labelled **Local practice**:
  - It is never stored as a submission and never awards points or a verdict.
  - Hidden tests stay on the server.
  - Only **Submit** through the trusted judge (`JUDGE_URL`) can award ranked verdicts.
- C++ and JavaScript keep the judge-only flow.
- States: loading the runtime, compiling, running, compile error (with line numbers), runtime error, timeout, output limit, stopped, unsupported browser.
- Draft autosave per language is unchanged.

### Rules
- Student code runs in a **sandboxed iframe with an opaque origin**, inside Web Workers:
  - It has no access to Campus Pod cookies, storage, authenticated APIs or page data.
  - Network access is limited to the static runtime files.
  - Messages in both directions are validated.
- Timeouts:
  - runtime loading: 90 s
  - Java compilation: 45 s
  - each run: 10 s
- Output is capped at 64 KB.
- **Stop** terminates the active worker immediately. The editor stays responsive, and the next run starts cleanly.

### Acceptance
- AC7: With `JUDGE_URL`/`JUDGE_TOKEN` unset, both Java and Python support all of the following on freshly edited code:
  - reads custom input and prints the expected output
  - runs sample tests
  - reports syntax and compile errors
  - stops an infinite loop
- AC8: No request carries student source or input off the page, except the existing draft save to Campus Pod.
- AC9: Results show "Local practice", and nothing is recorded or ranked.


## Update 2026-11-23: Proctored Mode

### Scope
- **Start.** The solve page (`/dsa/[id]`) gets a **Start proctored attempt** button.
  - Before starting, a short explanation says the attempt runs in fullscreen, and that leaving fullscreen or switching tabs pauses editing.
  - A proctored attempt is a ranked submission, so when the judge isn't configured the page says so and the button stays disabled.
- **Entering fullscreen.**
  - The button click itself requests browser fullscreen on the proctored workspace.
  - If fullscreen is refused or unsupported, a clear message appears and no attempt starts; nothing is recorded.
- **In fullscreen.**
  - A collapsible panel holds the problem: statement, examples, constraints and time limit.
  - The editor gets most of the space.
  - **Submit** and **Cancel attempt** stay visible.
  - The app header, sidebar, navigation, breadcrumbs, history and the custom-input runner are hidden.
  - For Java and Python, **Run sample tests** (Local practice, not ranked) stays available.
- **Restrictions inside the workspace.**
  - Copy, cut, paste, drag-and-drop insertion and the context menu are blocked, with a short notice when it happens.
  - Typing, selection, undo/redo, Tab indentation and keyboard focus navigation keep working.
  - In the editor, Tab indents and Shift+Tab moves focus out, so keyboard users are never trapped. Escape is reserved by the browser for leaving fullscreen.
- **Pausing.** Leaving fullscreen (Escape included) or hiding the tab pauses editing straight away, and the editor becomes read-only.
  - The pause is recorded once per episode.
  - An overlay offers **Resume fullscreen** and **Cancel attempt**.
  - Resume works only when fullscreen is back and the page is visible.
  - The code is never cleared.
- **Ending.**
  - After a judged submission, or a confirmed cancellation, fullscreen ends and the verdict shows in the normal page.
  - If a submission fails (judge unavailable, judge error, network), the code stays, the attempt stays open, and the student can retry.
- **Reloading.** If the page reloads during an attempt, the attempt is still open: the page shows it as paused, with Resume fullscreen and Cancel attempt.

### Rules
- **One open attempt per student per problem**, stored against the signed-in student; the server checks ownership on every action.
- **Submitting needs an active attempt:** not paused, not ended, owned by the caller.
- **One submission per attempt.** Repeated clicks or retries with the same submit key never create a second submission.
- **Events are persisted:** start, pause, resume, submit, submit_failed and cancel, each with the server time and a reason.
  - These events are reported by the browser, so they're **signals for review**, not proof.
  - Nothing is penalised automatically on them.
- **Ranked verdicts still come only from the trusted external judge.**

### Acceptance
- AC10: Start requests fullscreen. If it's unsupported or refused, a message appears and no attempt exists.
- AC11: Copy, cut, paste, drop and the context menu are blocked in the workspace; typing, selection, undo and Tab still work.
- AC12: Escape, leaving fullscreen or switching tabs pauses and records one event. Resume needs fullscreen plus visibility, and the code is unchanged.
- AC13: Cancel works while paused, ends the attempt, and leaves fullscreen.
- AC14: A judged submission ends the attempt and fullscreen. A failed one keeps the code and allows a retry. Concurrent or repeated submits create at most one submission.
- AC15: The server rejects submits for another student's attempt, and for paused, cancelled or already submitted attempts.
