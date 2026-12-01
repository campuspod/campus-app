# F12 Rankings & monthly rewards — PRD

References:
- S15 Rankings: Students / Colleges tabs, Period, Scope (My college / Region / India), the ranking table with a "You" tag, and College standings.
- S16 Rewards: the reward banner with View eligibility, the month picker, Your progress (monthly rank, points, points to first place, View rankings), and the Quizzes and Company DSA cards.

Names, scores and ranks in the screenshots are layout only. Nothing is seeded.

## How points work (shown on the page)
| Source | Points | Counted in the month of… |
|---|---|---|
| Quizzes | 10 per correct answer in a submitted attempt | the submission |
| Company DSA | first Accepted submit per problem: Easy 20 · Medium 40 · Hard 80 | the first acceptance |

- Months follow India time (IST).
- Only members tied to a verified college appear in student rankings.
- Hackathon results stay on hackathon pages and don't add points in v1.

## Scope
1. **Rankings** (`/rankings`, dual-theme dark & light via `cp-theme` + header `ThemeToggle`):
   - Top hero row with `Rankings` heading and `CLIMB THE LEADERBOARD` (`Compete. Learn. Get Recognized.`) banner.
   - Left tab toggle (**Students** / **Colleges**) + right filter controls (**Period** dropdown, **Scope** dropdown: **My college** / **Region** / **India**, and **How points work** button opening a modal popup with the `Quizzes`, `Company DSA`, and `Monthly Ranking` rules). Current month is **live and provisional**; past months show their **published** standings.
   - Leaderboard panel: Rank medal (ties share a rank), Student (avatar, linked profile, program/year) or College, College column (for students) / Students count (for colleges), and Points (`pts` total with Quiz & DSA breakdown). Your own row is highlighted with "You", and shown in the footer if outside the visible rows (top 10 preview with `?all=1` full list up to 50).
   - Right rail: real DB platform totals (**Active Students** tied to a college, approved **Colleges**, **3 Ranking Levels** — never fabricated counts) and the **College Standings** / **Student Rankings** cross-switch CTA card.
2. **Rewards** (`/rewards`):
   - The banner shows the selected month's published reward (for example, a one-month paid internship) with its eligibility text.
   - Month picker with the months that have a published reward.
   - **Your progress**: rank, points, points to first place, View rankings.
   - Cards linking to Quizzes and Company DSA.
   - Honest empty state when no reward is published.
3. **Admin monthly rewards** (`/admin/rewards`, plus the overview "Monthly reward" card):
   - **Create or edit** a month's reward: title, description and eligibility. Draft → Published.
   - **Review standings**: the live top 20 for that month, with an eligibility check (verified college + completed profile).
   - **Publish standings** freezes snapshots for the month: students (India), students per college, and colleges (India). After that, the landing page and past-month rankings read the snapshot. Publishing again for the same month is refused.
   - **Award**: choose the winner from the eligible students in the published snapshot. One winner per month. Audited, and the winner gets a notification.
4. **Landing leaderboard**: shows the latest published **college** standings (top 3), so no student names appear on the public page.

## Acceptance criteria
- AC1: Session required for rankings and rewards. Admin-only for publishing and awarding.
- AC2: Points are computed only on the server from stored attempts and accepted submissions, and match the table above (tested).
- AC3: Snapshots are immutable once published (one per month and kind). One award per month.
- AC4: Empty and provisional states are honest. Without a database: unavailable.
- AC5: Matches S15 and S16 at 1280 px, works at 375 px, and is `noindex`.
