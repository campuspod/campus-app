# F23 — My Skills (PodBrain): evidence-based skill mastery

Source: MVP Kit v1.1 (`docs/01_PRODUCT_REQUIREMENTS.md`, module **PodBrain**, and `docs/03_LEARNING_ENGINE.md`), adapted to Campus Pod's stack. This is the first slice of the kit. The kit's other modules depend on it: PodPlan, PodRecall, readiness and the TPO cohort view.

## Problem
Students see their quiz scores, solved DSA problems and learning checkpoints in separate places. Nothing tells them which skills they've actually shown they can do on their own and which skills are only guesses. Passive completion can also hide gaps.

## Who
- **Students** see only their own skill state.
- Faculty, admins and anyone else see nothing from this feature in this slice. (The kit's TPO view later shows cohort aggregates only, never one student's private history.)

## What the student gets (`/skills`, nav item "My Skills", after Opportunities)
1. **Skill list.** One row for each skill the student has real evidence for. Each row shows:
   - a mastery status: *Not enough evidence*, *Emerging*, *Developing*, *Demonstrated* or *Retained*
   - a confidence label (low, medium or higher)
   - how many distinct items they solved on their own, and how many of those were correct
   - practice-only activity, counted separately
   - when the last evidence was recorded
   - when the next review is due
2. **Why this status.** A one-line rationale for each skill. Examples: "2 of 3 independent items correct; needs 1 more distinct item", or "Demonstrated; retained needs a success 7+ days after the first".
3. **Mistake patterns** for DSA, taken from objective judge verdicts. Categories: compile, wrong answer, runtime, time limit. There are no AI guesses.
4. **Readiness coverage.** The kit's software-engineer readiness weights apply: DSA 30, programming 20, core CS 15, aptitude 10, communication 10, projects 10, resume 5.
   - The page shows which competencies have evidence.
   - The overall index stays **hidden** while coverage is below 70%, or while DSA or programming has no evidence.
   - It is never shown as a chance of getting hired.
5. **Empty state.** If there's no evidence yet, the page invites the student to take a daily quiz, solve a DSA problem or do a learning checkpoint. No numbers are shown.
6. **Assisted vs independent.** The page shows the difference clearly. Learning checkpoints show the answers and allow retakes, so they count as *practice*. They're shown, but they never raise mastery.

## Rules (from the kit, kept)
- Mastery is a starting estimate (BKT baseline). Model version `bkt-v1`. It isn't a probability of placement and isn't calibrated.
- These count as **unknown** and never as failure:
  - judge or infrastructure failures
  - unanswered quiz questions
  - DSA runs against sample tests only
- Several submissions on the same problem on the same local day (Asia/Kolkata) count as **one** observation.
- A repeated identical observation doesn't raise mastery a second time.
- Duration is never used as a penalty.
- No streaks or pressure mechanics.

## Out of scope for this slice
These come in later slices:
- diagnostic test (U02)
- adaptive plan and roadmap (PodPlan, U04)
- revision queue screen (PodRecall, U06)
- AI hints (PodMentor), which need an AI provider
- interviews
- TPO cohort view
- data export and deletion

Also out of scope:
- **Student corrections to evidence.** No evidence is entered by hand yet.
- **Postgres.** The Neon URL the owner shared is not used. Campus Pod stays on MongoDB (owner decision pending).

## Data
There's no new input and no seed or demo data. Everything comes from records the student already created:
- submitted `quizAttempts`
- DSA `dsaSubmissions` of kind `submit`
- `learningProgress` checkpoints

When there are no records, the page shows the empty state.

## Acceptance
- A student with no activity sees the empty state, with no mastery numbers.
- Two students with the same profile but different evidence get different statuses.
- A judge error, an unanswered question or a sample run doesn't change mastery.
- Resubmitting the same problem the same day doesn't change the count of distinct items.
- Checkpoint results appear as practice and never raise mastery.
- *Demonstrated* needs a probability of at least 0.85 **and** at least 3 distinct independent items. *Retained* also needs an independent success at least 7 days after the first one.
- The readiness index is hidden below 70% coverage.
- Signed-out users are redirected to log in. The page is `noindex` and isn't in the sitemap.
- The admin can turn the section off with the `skills` feature flag (F21).
