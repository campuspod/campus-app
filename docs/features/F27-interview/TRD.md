# F27 — TRD: interview practice

## Data
- **`interviewQuestions`** is a CMS kind in `content-items.js`.
  - Fields: `title`, `round` (`technical` or `hr`), `skill`, `keyPoints`, `followUp`, `modelAnswer`, `audience`, `startsAt`, `endsAt`.
  - Lifecycle, versioning and audit come from the shared CMS: draft → published → archived.
- **`interviewSessions`** stores one session per start.
  - Fields: `{ userId, round, skill, questions: [{ id, version, title, followUp, keyPoints: [], modelAnswer, skill }], answers: { [qid]: { main, followUp } }, status: "started"|"submitted"|"self_scored", startedAt, deadline, submittedAt, late, ratings: { [qid]: { technical?, reasoning, clarity, examples } }, scoredAt }`
  - Indexes:
    - `{userId, startedAt: -1}`
    - a partial unique index `{userId}` where `status: "started"`, which allows one active session per user

## Code
- **`src/lib/shared/interview.js`**:
  - `ROUNDS`, `RUBRIC` (dimensions and anchors), `dimensionsFor(round)`, `pickQuestions(pool, seen, n)` and `actionList(session)`.
- **`src/lib/server/interviews.js`**:
  - `availableSkills(db, user, round)`
  - `startSession`: reuses the active session, otherwise snapshots the questions. A duplicate key on the partial index returns the active session.
  - `saveAnswer`: rejected after submit.
  - `submitSession`: idempotent.
  - `rateSession`: only after submit; checks the dimension set and the 0–4 range.
  - `sessionView`: hides key points and model answers until submitted.
  - `recentSessions`.
  - Visibility uses the same audience rule as F20: `all` or the user's college, published, inside the window.
- **`src/app/api/interview/route.js`**: `memberPost` with a discriminated union of `start`, `answer`, `submit` and `rate`. Rate limit: 300 per hour.
- **Admin**:
  - `src/app/(admin)/admin/(shell)/interview/page.js`
  - `ItemForm`: fields, plus round and skill selects
  - `ItemManager`: summary line
  - `ItemsAdminPage`: copy
  - `AdminNav`: entry
- **Student**: `src/app/(app)/interview/page.js` and `layout.js` with `FeatureGate("interview")`, plus `components/interview/InterviewRunner.jsx` and `interview.module.scss`.
- **Wiring**: nav, `PROTECTED_PREFIXES`, `FEATURES.interview` (page and API), `THEMED_ROUTES`, the PageHero glyph and `indexes.js`.

## Tests
`tests/interview.test.js` covers:
- question picking order
- the rubric dimensions for each round
- the action list
- schema allowlists
- the start-reuse rule (one active session)
- the snapshot is unaffected by a later question edit
- secrets are hidden before submit
- no answer saves after submit
- rating validation
- owner-only reads
- audience and window visibility
- self-scores don't change mastery

## Verification
### 2026-12-01
- Feature tests: tests/interview.test.js (9 tests). All passed against a throwaway in-memory MongoDB replica set, with test-only fixtures.
- Full Vitest run: **33 files, 278/278 passed.**
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the new routes were produced. The owner's `:3000` server was not touched.
- **Not run:** E2E and the signed-in visual check, both on hold per owner instruction (2026-12-01).
