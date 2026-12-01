# F25 — Study plan (PodPlan): plan setup and daily roadmap

Source: MVP Kit v1.1. This covers:
- module **PodPlan**
- screens **U01** (the planning part of onboarding) and **U04** (roadmap)
- backlog item **CP-006** (the planner half)
- acceptance rows **AC-01** (different evidence gives a different plan) and **AC-05** (repair after a missed day)

It builds on F23 (mastery) and F24 (due reviews).

## Problem
Students follow static lists. Those lists ignore what each student has already shown, what's due for review, how much time they really have, and their deadline.

## What the student gets (`/plan`, nav item "Study Plan", after Revision)
1. **Plan setup.** The student fills in these fields once and can edit them later:
   - Goal role: one of Campus Pod's role templates (Software Engineer, Backend Developer and so on), with a choice of internship or job.
   - Minutes per day: 15 to 240.
   - Available weekdays.
   - Optional target date, for example a placement drive.
   - Preferred coding languages, where Java and Python come first.
   - An **explicit, separate consent checkbox**: "Use my quiz, DSA, revision and learning records to plan my study." Without it, no plan is built.
2. **Today's plan.** A list of tasks that never adds up to more than today's minutes. Each task shows:
   - its purpose: revision, learn, practice or assessment
   - its minutes
   - a link to where the task is done
   - a **reason**, for example "Due for review", "Emerging in SQL: 2 wrong answers on DSA", or "No evidence yet for REST APIs, which your goal role requires"

   The order is deterministic, with the kit's priority formula and a stable tie-break.
3. **Mark done.** Ticking a task records engagement only. It **never** changes mastery. Mastery comes only from scored work (F23).
4. **Rebuild today's plan.** This makes a new plan version. Completed tasks are kept, and the remaining minutes are re-planned with current evidence. Earlier versions stay unchanged.
5. **Missed days.** Due reviews and gaps that weren't done carry into today and are marked "Carried over". Overdue work is never erased.
6. **Rest days.** On a day the student didn't mark as available, no tasks are planned, and the page says so.
7. **This week.** Each of the next 7 days shows whether the student is available and how many reviews come due that day.
8. **Deadline check.** If the target date can't cover all goal skills at the chosen minutes, the page warns and shows the trade-off: required skills first, preferred skills later. It never claims the date is guaranteed.
9. **Stop planning.** This withdraws consent and deletes the student's own plan settings and plans. Mastery and revision stay, because those are views of the student's own records.

## Rules (from the kit)
- **Priority** = 4×due + 3×gap + 2×remediation + 1×coverage gap. The kit's drive-urgency term is 0 for now: opportunities don't carry verified skill requirements yet.
  - `gap` is 1 − mastery. An unknown skill uses 1 − 0.25 = 0.75.
  - A tie is broken by task id.
- **Budget split.** About 30% goes to revision when reviews are due, about 50% to learning and practice, and about 20% to independent assessment. Unused minutes go to the next-highest priorities. The plan never exceeds the day's minutes.
- **Mastery limits.** Skills already *Demonstrated* or *Retained* get no new tasks; review handles them. Prerequisite gating isn't applied yet: the repo has no reviewed skill DAG, which the kit's `skills.csv` uses different keys for.
- **Local time.** Plan days are local dates (Asia/Kolkata), stored in UTC.
- **No pressure.** There are no streaks and no punishment for missed days.

## Access
- The plan belongs only to the student who owns it. It is `noindex`.
- The `plan` feature flag (F21) covers the page and `/api/plan`.

## Out of scope
- calendar sync
- reminders
- drive-specific sprints (they need verified skill requirements on opportunities; see F26)
- multi-role optimisation
- AI explanations
