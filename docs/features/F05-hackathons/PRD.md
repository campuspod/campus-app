# F05 Hackathon journey — PRD

References:
- S06: Hackathons → Discover.
- S07: My Hackathon.
- S17: Organizer dashboard.
- S19: Judge dashboard.

Names, scores, people and dates are layout only.

## First full workflow
admin grants organizer → organizer creates and publishes a hackathon (rounds + criteria) → a team lead registers their F06 team → the organizer approves → the round opens and the team submits → the organizer assigns judges and moves the round to judging → judges score and submit → the organizer publishes the round → students see scores, their breakdown and feedback.

## Roles
| Role | How it's granted | Can do |
|---|---|---|
| Admin | Owner setup / existing | Grant or revoke the global `organizer` role by email (`/admin/roles`). Audited. |
| Organizer | Admin grant | Create hackathons. Manage only hackathons they organize. |
| Judge | Organizer assigns an existing member by email, per hackathon | Score submissions only in the hackathons they're assigned to. |
| Student | Registration | Discover, register a team they lead, submit, see published results. |

There's no role switcher. Each area checks the role on every request.

## Scope
1. **Organizer** (`/organizer`, `/organizer/new`, `/organizer/[id]`), in its own shell with an "Organizer" badge.
   - **Create a hackathon:**
     - title, summary, description and location
     - mode (Online / Hybrid / On campus)
     - team size (min–max)
     - registration close, start and end dates
     - 1–5 rounds (name, brief, due date)
     - 1–6 scoring criteria (name, max points)
   - **Publish a hackathon** (draft → published) when its dates are valid.
   - **Dashboard (S17):**
     - event selector
     - current round progress (evaluations submitted / expected)
     - judges with their completion
     - registration queue (approve/reject)
     - round results: preview, plus publish (disabled until every evaluation is in)
   - **Rounds:** Upcoming → Open (accepting submissions) → Judging (submissions closed) → Published.
2. **Judge** (`/judge`, S19):
   - Assigned submissions for rounds in Judging, with a status per submission.
   - Scorecard with one number per criterion (0–max) and the total.
   - Feedback text.
   - **Save draft** / **Submit evaluation**. Submitted evaluations are locked.
   - Links to the team's deck and demo open in a new tab.
3. **Student:**
   - **Discover** (`/hackathons`, S06): a featured hackathon (the next one to close), plus a list with search and filters for mode and team size.
   - **Details** (`/hackathons/[id]`): the full brief, rounds, and **Register team**. You pick a team you lead whose size fits.
   - **My Hackathon** (`/hackathons/my`, S07):
     - a round stepper
     - the current round's brief and due date
     - the submission form: demo link, deck link, notes
     - your team
     - Live scores (latest published round standings)
     - your score breakdown
     - judge feedback (anonymous)
4. Deck **uploads** need storage. Until it's configured, teams paste a deck **link** (https), and the screen says so.
5. `/explore` and the landing page list published hackathons (F00 loader) and link to the member detail page.

## Rules
- A student can be on only one registered team per hackathon (enforced by a unique entrant key).
- The team must have between min and max members when it registers.
- Registration closes at `registrationClosesAt`.
- Only approved registrations can submit. Any member can submit while the round is Open and before it's due. Resubmitting replaces the earlier submission.
- Judges evaluate every submission in rounds they're assigned to. Evaluations are unique per judge, round and submission. Scores are integers between 0 and the criterion max.
- Publishing requires every expected evaluation to be submitted. Results are a snapshot: average per criterion and in total, ranked. Ties share a rank. Feedback is shown without judge names.

## Acceptance criteria
- AC1: Role, ownership and assignment checks on every read and write (tests cover the 403s).
- AC2: Without a database: unavailable states and 503.
- AC3: zod validation on every write. Dates must be ordered (registration close ≤ start < end; round due dates inside the window).
- AC4: Concurrency is safe for registration (one team per member) and evaluation (unique key).
- AC5: Empty states, with no fake events, teams, judges or scores.
- AC6: S06, S07, S17 and S19 layouts at 1280 px work at 375 px. All member, organizer and judge pages are `noindex`.
