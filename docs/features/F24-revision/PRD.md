# F24 — Revision (PodRecall): due-review queue

Source: MVP Kit v1.1. This covers module **PodRecall**, screen **U06**, and backlog item **CP-006** (recall half). It builds on F23.

## Problem
Students solve a question once and forget it. Nothing brings that question back at the right time, and nothing checks whether they can still answer it without help.

## What the student gets (`/revision`, nav item "Revision", after My Skills)
1. **Due today.** These are items the student has already attempted on their own and whose review date has come. Items are:
   - daily-quiz questions they answered
   - Company DSA problems they submitted

   The list is capped at **20 a day**, oldest due first. Anything beyond the cap carries over, and the page says how many are waiting. Overdue items are never erased.
2. **Quiz recall.** The question and its options are shown **without** the answer. The student picks an option. Only then does the server reveal whether it was right, the correct option, the explanation, and when the question comes back next.
   - Optionally, the student rates it "Hard", "OK" or "Easy". The rating is stored but doesn't change the baseline interval yet.
3. **DSA recall.** The page shows a "Solve again" link to the problem. Each new submission counts automatically. Several submissions on the same day still count as one observation.
4. **Next due** and an "upcoming this week" count.
5. **Empty states:**
   - nothing attempted yet: an invitation to take a quiz or solve a problem
   - nothing due now: shows when the next item is due

## Rules (kit baseline, not FSRS)
- **Intervals:** after a correct answer, 1 day, then 3, 7, 14 and 30 days. After a miss, 1 day, and the streak resets.
- **One recall answer per item per local day (Asia/Kolkata).** If the same answer is sent again, it returns the first result and never counts twice.
- **Only due items can be answered.** Answering early returns `409 not_due`. Otherwise the schedule could be gamed.
- **Only the student's own items can be answered.** The student must have submitted the original quiz attempt. Anyone else gets `404`.
- **Recall answers feed F23 mastery** as independent observations on the **same item**. They raise confidence in retention ("Retained"), but they never increase the count of distinct items, because a repeat isn't unseen transfer.
- **No streaks, no pressure.** The page shows a plain count.

## Access
- Signed-in students only, and only their own items. The page is `noindex`.
- The `revision` feature flag (F21) can turn the page off. It covers both the page and `/api/revision`.

## Out of scope
- FSRS
- recall of learning-module checkpoints (they are practice)
- reminders by email or push (opt-in reminders need the notification work)
