# F24 — TRD: revision queue (PodRecall)

## Data
New collection: `recallAttempts`.

Each document has these fields:
- `userId`
- `item`: the F23 item key, `quiz:<quizId>:<qid>`
- `skill`
- `day`: the local day, YYYY-MM-DD
- `optionId`
- `correct`
- `rating`: `hard`, `ok`, `easy` or null
- `at`

Indexes:
- `{userId, item, day}`, unique. This enforces one recall observation per item per local day.
- `{userId, at: -1}`

The original quiz attempt and DSA submission records are not changed.

## Code
- **`src/lib/shared/mastery.js`**
  - `recallEvidence(rows)` turns recall rows into events. Key: `recall:<item>:<day>`. Mode is `independent`, with `learning: false`, on the same item.
- **`src/lib/shared/revision.js`** (pure functions)
  - `itemSchedules(events)` groups scored independent events by item and runs `reviewSchedule`. It returns `{ item, skill, due, streak, last }` for each item.
  - `revisionQueue(schedules, now, cap = 20)` returns:
    - `due`: due items sorted oldest first, sliced to `cap`
    - `waiting`: the overflow past the cap
    - `upcomingWeek`
    - `nextDue`
- **`src/lib/server/mastery.js`**
  - `collectEvidence(db, userId)` is extracted from `skillOverview` so F23 and F24 share it. It now also reads `recallAttempts`.
- **`src/lib/server/revision.js`**
  - `revisionView(db, userId, now)` hydrates the due items:
    - Quiz items get `{prompt, options}` and **never** `correctOptionId` or `explanation`.
    - DSA items get `{problemId, title}`.
  - `answerRecall(db, userId, {item, optionId, rating}, now)`:
    1. Parses the item and loads the question.
    2. Checks that the user has a submitted attempt for that quiz. If not, it returns 404.
    3. Validates the option. If invalid, it returns 400.
    4. Checks that the item is due. If not, it returns 409 `not_due`.
    5. Inserts the recall row. On a duplicate key, it returns the existing result with `replayed: true`.
    6. Returns `{correct, correctOptionId, explanation, nextDue}`.
- **`src/app/api/revision/route.js`**
  - A POST handler wrapped in `memberPost` (same-origin, then session, then zod, then readiness, then flag).
  - Uses `recallAnswerSchema`.
  - Rate limit: 300 per user per hour.
- **Page and UI**
  - `src/app/(app)/revision/page.js` and `layout.js`, with `FeatureGate("revision")`.
  - `src/components/revision/RecallCard.jsx` (client component).
  - `revision.module.scss`.
- **Wiring**
  - Nav: "Revision" after "My Skills". `tests/nav.test.js` is updated.
  - `PROTECTED_PREFIXES`, `FEATURES` (`revision`, page and API), `THEMED_ROUTES`, the PageHero glyph and `indexes.js`.

## Security
- Each read and write is scoped by query to the session's `userId`.
- The correct answer is only ever returned after a recorded answer, for the student's own already-submitted quiz. The F10 review page already shows it to that same student.
- The DSA problem title comes from published problems only. Hidden tests are never read.

## Tests
`tests/revision.test.js` covers:
- the queue cap and ordering
- the interval reset
- answer flows: correct, wrong, not due, not owner, invalid option, same-day replay
- recall feeding F23 retention without adding distinct items
- no answer key in the view

## Verification
### 2026-12-01
- Feature tests: tests/revision.test.js (8 tests). All passed against a throwaway in-memory MongoDB replica set, with test-only fixtures.
- Full Vitest run: **33 files, 278/278 passed.**
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the new routes were produced. The owner's `:3000` server was not touched.
- **Not run:** E2E and the signed-in visual check, both on hold per owner instruction (2026-12-01).
