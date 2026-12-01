# F25 — TRD: study plan (PodPlan)

## Data
- **`studyPlans`**: one document per user. Unique index `{userId}`.
  - Fields: `{ userId, goal: {template, track}, dailyMinutes, days: [0..6], deadline: Date|null, languages: [], consent: {version: "plan-v1", at}, createdAt, updatedAt }`
- **`dailyPlans`**: one document per user, day and version. Unique index `{userId, day, version}`, plus an index `{userId, day: -1}`.
  - Fields: `{ userId, day, version, tasks: [{ id, kind, title, href, minutes, reason, priority, carried, doneAt }], budget, restDay, createdAt, cause }`
  - The current plan is the highest version.
  - Earlier versions are never modified. The only thing written to a version afterwards is `doneAt`.

## Code
- **`src/lib/shared/planner.js`** contains pure functions:
  - `candidates({ goalSkills, skills, schedules, now })`: builds the task candidates.
    - revision tasks: one per due DSA problem, plus one grouped quiz-recall task
    - learn tasks: a learning module (`moduleFor`) for unknown or emerging skills
    - practice tasks: `/practice?skill=…` for unknown, emerging or developing skills
    - assessment tasks: Company DSA for DSA-kind skills that aren't yet demonstrated
    - Each candidate carries a reason and a flag vector.
  - `priorityOf(flags)`: the kit formula.
  - `selectTasks(cands, budget, { keep })`: fills buckets by quota, then redistributes leftover minutes. Tasks in `keep` (completed tasks during a replan) are counted against the budget first.
  - `buildPlan(input)` returns `{ tasks, budget, restDay }`.
  - `deadlineCheck({ goalSkills, skills, settings, now })` returns `{ feasible, neededMin, availableMin, requiredOnlyMin }` or null.
  - `weekView(settings, schedules, now)`.
- **`src/lib/server/plan.js`**:
  - `getPlanPage(db, userId, now)`: returns the settings. If consent was given, it also gets today's current plan, generating and inserting v1 if none exists. Inserts are idempotent through the unique index. Carried tasks are the ids that were left undone in the latest earlier day's plan.
  - `saveSettings`
  - `setTaskDone`: positional `$set` on the current version only.
  - `replan`: version + 1, keeping done tasks.
  - `stopPlanning`: deletes this user's `studyPlans` and `dailyPlans`.
- **`src/app/api/plan/route.js`**: `memberPost` with `planActionSchema`, a discriminated union of `settings`, `done`, `replan` and `stop`. Rate limit: 120 per user per hour.
- **Page and components**:
  - `src/app/(app)/plan/page.js` and `layout.js`, with `FeatureGate("plan")`.
  - `src/components/plan/PlanSettingsForm.jsx`, `PlanTasks.jsx` and `plan.module.scss`.
- **Wiring**: nav "Study Plan" after "Revision", `PROTECTED_PREFIXES`, `FEATURES.plan` (page and API), `THEMED_ROUTES`, the PageHero glyph, and `indexes.js`.

## Security
- Every read and write is filtered by the session `userId`.
- The client never sends priorities, minutes, mastery or task content. It sends only settings, task ids and actions. The server regenerates everything.
- Settings are checked by zod with allowlists: template keys, track, minutes range, weekday numbers, a date at or after today, and language keys.

## Tests
`tests/plan.test.js` covers:
- AC-01: two students with identical settings and different evidence get different task ids
- the budget is never exceeded, and the quotas hold
- stable ordering
- rest days
- AC-05: missed-day carry-over
- a replan keeps done tasks and increments the version
- done doesn't change mastery
- no plan without consent
- stop planning deletes only that user's plan data
- the deadline warning

## Verification
### 2026-12-01
- Feature tests: tests/plan.test.js (15 tests; covers AC-01 different evidence → different plan, AC-05 missed-day carry-over). All passed against a throwaway in-memory MongoDB replica set, with test-only fixtures.
- Full Vitest run: **33 files, 278/278 passed.**
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the new routes were produced. The owner's `:3000` server was not touched.
- **Not run:** E2E and the signed-in visual check, both on hold per owner instruction (2026-12-01).
