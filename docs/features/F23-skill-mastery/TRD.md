# F23 — TRD: skill mastery (PodBrain)

## Design choice: the source records are the event log
The kit asks for an event-sourced evidence log with replay-safe keys. Campus Pod already stores immutable, final records:
- submitted `quizAttempts` (one per quiz per student, which a unique index guarantees)
- `dsaSubmissions` (insert-only)

F23 reads those records and **derives** the evidence events with a pure, deterministic function. That function gives each event a stable key. Then F23 replays the events through BKT.

Why derive instead of storing:
- Recomputing always gives the same result, so replays are harmless.
- There's no second copy of the evidence that could drift from the source.
- Nothing is backfilled or invented.
- The quiz, DSA and judge hot paths don't change.

A persisted projection (for the planner and TPO aggregates) is deferred to the slice that needs it.

## Modules
- `src/lib/shared/mastery.js` holds pure functions. Nothing here touches I/O.
  - `bktUpdate(prior, obs)`: the kit formula (P0 0.25, slip 0.10, guess 0.20, transition 0.08), clipped to [0.01, 0.99].
    - Returns `prior` unchanged when the observation is practice-only, has `correct === null`, or is an infra error.
    - The transition step applies only when `learning` is true.
  - `quizEvidence(quiz, attempt, skill)` turns each question into an event.
    - Key: `quiz:<attemptId>:<qid>`. Item: `quiz:<quizId>:<qid>`.
    - Mode is `independent`; `learning` is false.
    - An unanswered question gives `correct: null`.
  - `dsaEvidence(submissions, problem, skill)` groups `submit` rows by local day (Asia/Kolkata), giving one event per group.
    - Key: `dsa:<problemId>:<day>`. Item: `dsa:<problemId>`.
    - Correct if any submit that day was accepted.
    - `judge_error` rows are ignored. A day with only judge errors produces no event.
    - Mode is `independent`. `learning` is true unless the submit was proctored, because practice gives sample-test feedback.
    - Mistake categories come from the non-accepted verdicts.
  - `checkpointEvidence(progress, skill)`: key `module:<skill>`, mode `practice`. It is never used by BKT.
  - `masteryFor(events, now)` sorts events by time and dedupes them by key.
    - A conflicting duplicate is rejected and counted as an `integrity` issue; it fails closed.
    - It replays BKT and returns `{ p, status, confidence, items, correctItems, practice, lastAt, firstSuccessAt, retained, reviewDue, reason }`.
  - `statusFor(...)` implements the kit's cut-offs:
    - fewer than 2 distinct independent items: `unknown`
    - p < 0.60: `emerging`
    - p < 0.85, or fewer than 3 items: `developing`
    - otherwise: `demonstrated`
    - `retained` additionally needs an independent correct at least 7 days after the first independent correct.
  - `confidenceFor(items)`:
    - fewer than 3 items: low
    - 3 to 5 items: medium
    - 6 or more items: higher
  - `reviewSchedule(events)` uses the kit's review intervals 1, 3, 7, 14 and 30 days over independent events. A miss resets to 1 day.
  - `readiness(skills)` groups skills into competencies through `COMPETENCY_OF`. Each competency's score is the mean p × 100 of its non-unknown skills.
    - It returns per-competency coverage.
    - The index is `null` when coverage is below 0.70 or when DSA or programming is unknown.
- `src/lib/shared/dsa-topics.js` (`DSA_TOPIC_SKILL`) is product config: it maps each problem-bank topic to one primary skill key.
- `src/lib/server/mastery.js` (`skillOverview(db, userId, now)`) reads the user's records using existing indexes, then calls the pure functions.
  - `quizAttempts {userId, submittedAt}`
  - `dsaSubmissions {userId, problemId, createdAt}`
  - `learningProgress {userId, skill}`
  - The quiz and problem documents are fetched by `_id $in`.
  - Only `userId === session user` is ever read, so the ownership check is built into the query.
- Page `src/app/(app)/skills/page.js` (server component) plus `layout.js`, which wraps the page in `FeatureGate feature="skills"`.
  - Calls `requireUser("/skills")`.
  - The `(app)` layout already sets `robots noindex`.
  - Uses the database readiness check and a StatePanel for unconfigured or error states.
- Wiring:
  - `STUDENT_NAV`: "My Skills" appended after Opportunities, with `tests/nav.test.js` updated.
  - `PROTECTED_PREFIXES`: `/skills` added (`site.js`).
  - `FEATURES`: `skills` flag added.
  - `THEMED_ROUTES` and the PageHero `skills` glyph added.

## Skill mapping
- **Quiz:** `primarySkill(topic)` (most specific match: longest matched term), falling back to the first tag that normalizes. If neither maps, the quiz is counted as "unmapped" and not scored.
- **DSA:** `DSA_TOPIC_SKILL[topic]`, then `primarySkill(topic)` (most specific match: longest matched term), then the first normalizable tag. If none of those works, the skill is `algorithms`.

## Security
- No new API route; the page is read-only.
- No input other than the session.
- Hidden test data is never read. Only `verdict`, `kind`, `createdAt`, `proctored` and `problemId` are projected.

## Tests
`tests/mastery.test.js` covers:
- the pure engine
- the server overview against an in-memory replica set, using test-only fixtures
- the nav order

## Verification
_(appended after implementation)_

### 2026-12-01
- `tests/mastery.test.js`: 16 tests.
  - Covers the BKT formula, clipping and transition.
  - Ignores practice, unknown and infra observations.
  - Status cut-offs, including retained.
  - Same profile with different evidence gives a different status.
  - Replays are harmless, and conflicts fail closed.
  - Review intervals.
  - Quiz, DSA and checkpoint derivation.
  - Readiness suppression and its formula.
  - The `skills` flag routing.
  - The server overview on an in-memory replica set: owner-only reads, no hidden-test leakage, and the empty state.
- Full Vitest run: **27 files, 223/223 passed.** `tests/nav.test.js` was updated for "My Skills".
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the `ƒ /skills` route was produced. The owner's `:3000` server was not touched.
- A bug was found while writing the tests: quiz topics such as "SQL joins" mapped to the generic `sql` skill. They now map to the most specific skill (`primarySkill`, where the longest matched term wins).
- **Not run:**
  - E2E and the signed-in visual check, on hold per owner instruction (2026-12-01).
  - Live data. The page derives everything from real records, so it shows the empty state until a student has submitted quizzes or DSA problems.
- Update (2026-12-01): F24 recall answers now feed mastery, as independent observations on the same item. `collectEvidence` is shared with F24, F25 and F27. Full suite: 278/278 passed.
