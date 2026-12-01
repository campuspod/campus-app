# F10 — TRD

## Files
- `src/lib/server/quizzes.js`:
  - Admin: `createQuiz`, `updateQuiz`, `setQuizStatus`, `adminQuizzes`, `getQuizForEdit`.
  - Student: `hub(db, userId)`, `quizHubView(db, user)`, `startAttempt`, `saveAnswer`, `submitAttempt`, `getAttemptView`, `getReview`, `finalizeIfExpired`.
- Components (`src/components/quizzes/`): `QuizHeroArt.jsx`, `quiz-hub.module.scss` (dual-theme `/quizzes` styles isolated from `quiz.module.scss`).
- Schemas: `quizValuesSchema`, `quizAdminActionSchema`, `quizStudentSchema`.
- APIs:
  - `POST /api/admin/quizzes` (create)
  - `POST /api/admin/quizzes/[id]` `{action: update|publish|archive}`
  - `POST /api/quizzes/[id]` `{action: start|answer|submit}`
- Pages:
  - `(admin)/admin/(shell)/quizzes/{page,new/page,[id]/page}.js`
  - `(app)/quizzes/{page,[id]/page,[id]/review/page}.js`

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `quizzes` | `{title, topic, kind: daily\|weekly, durationMin, opensAt, closesAt, questions[{id, prompt, options[{id,text}], correctOptionId, explanation}], status, version, createdBy, createdAt, updatedAt}` | `{status, kind, opensAt}` |
| `quizAttempts` | `{quizId, userId, startedAt, deadline, answers{qid: optionId}, status: in_progress\|submitted, submittedAt, score, total, timeTakenMs}` | `{quizId, userId}` unique, `{userId, submittedAt}` |

## Timing
- `deadline = min(startedAt + durationMin, closesAt)`.
- `saveAnswer` matches only `{status: in_progress, deadline > now − 30s}`.
- `submitAttempt` scores from stored answers merged with the final answer map (only before deadline + grace). After that, submit and any read finalise from the stored answers.

## Checks
- Vitest:
  - schema (exactly one correct option that exists among the options, date order)
  - admin-only create
  - published read-only
  - student view has no `correctOptionId` or `explanation`
  - one attempt under concurrent starts
  - answer validation (unknown question or option)
  - scoring
  - deadline enforcement with grace
  - review only after submit
  - hub progress and accuracy
- Manual: guards, build.

## Implementation notes
- Questions are only sent to the student once their attempt has started, so the questions can't be read before the timer starts.
- `getAttemptView`, `hub` and `getReview` finalise expired attempts on read, so no scheduler is needed.
- Quiz authoring is admin-only (`adminPost`). The admin overview's "Create quiz" button and the "Quiz library" nav entry are now live, and Quizzes is enabled in the student nav.
- Quiz reminder notifications need a scheduler (time-based), so they're deferred. The F09 `quiz` preference is stored now.
- "View rankings" waits for F12. The hub says "Rankings open in a later release."
- Attempts store `score`, `total` and `timeTakenMs` for F12 rankings.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 84/84. The new `tests/quizzes.test.js` covers:
  - schema: exactly one correct option that exists among the options, minimum option count, date order
  - published quizzes are locked; publishing is audited
  - **no answer leakage**: the student view has no `correctOptionId` or explanations, and no questions before starting; review is locked until submitted, then shows the chosen and correct answers with explanations
  - server-side scoring; a repeat submit doesn't re-score
  - **6 concurrent starts → 1 attempt**
  - unknown question or option → 400; a quiz that isn't open → 409; a draft → 404
  - deadline plus grace: a late save → `time_up`, auto-finalised from saved answers; late submit answers are ignored; the timer is capped at the close time
  - hub: current daily/weekly quiz, attempt state, progress and accuracy, owner-scoped recent attempts
- Production build against the live database ✅:
  - `/quizzes*` and `/admin/quizzes*` redirect to login when signed out.
  - The student API returns 401 without a session and 403 cross-origin. A client-supplied `score` field is rejected with 400 (strict schema).
- **Pending**: the signed-in visual check at 1280 and 375 px, and a live attempt with a student account (needs SMTP).

## Verification results (2026-11-30): dual-theme Quiz Hub (`/quizzes`)
- Automated (`npx vitest run --maxWorkers=2`): 22/22 test files passed, 169/169 tests passed in `25.30s` (`tests/quizzes.test.js` 8/8 passed; `hub()` contract preserved while `quizHubView()` adds monthly progress and attempt kind/points metadata).
- Production build (`npm run build`): compiled cleanly (`81/81` static pages generated).
- Authenticated Chromium `axe-core` (`wcag2a`, `wcag2aa`) on `/quizzes`: `0` violations (26 passed) in Dark theme and `0` violations (26 passed) in Light theme.
- Signed-in Playwright visual & layout verification (`/login` -> `/quizzes`, `verify_quizzes.py`):
  - `Quizzes mobile 375 overflow: False` at `375×812`.
  - `Console errors: []` across Dark (`1440×860`), Light (`1440×860`), and Mobile (`375×812`).
  - Visual inspection confirmed consistent dark/light layouts (`QUIZ HUB` hero with subtle geometric grid + thin vector trophy, `Daily Quiz` & `Weekly Quiz` cards, 6 `Practice by Subject` tiles linking to `/practice?skill=...`, `Your Progress` SVG accuracy ring + live monthly stats, `Recent Attempts` table, and `Top Performers` leaderboard preview with honest empty states when no seeded data exists).
