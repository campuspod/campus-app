# F05 — TRD

## Files
- `src/lib/shared/hackathon-options.js`: modes, limits, round states.
- `src/lib/server/hackathons.js`:
  - create, update, publish
  - round transitions
  - `discover`, `getHackathonView`, `organizerHackathons`, `organizerDashboard`
  - `assignJudge`, `removeJudge`
  - `registerTeam`, `decideRegistration`, `myHackathons`, `myHackathonView`
  - `submitRound`
  - `judgeAssignments`, `saveEvaluation`, `previewResults`, `publishResults`
- `src/lib/server/roles.js`: `grantRole` / `revokeRole` (admin, audited).
- APIs (memberPost / adminPost):
  - `POST /api/admin/roles`
  - `POST /api/organizer/hackathons` (create)
  - `POST /api/organizer/hackathons/[id]` `{action}`
  - `POST /api/hackathons/[id]` `{action: register|submit}`
  - `POST /api/judge/evaluations`
- Pages:
  - `(app)/hackathons/page.js`, `(app)/hackathons/[id]/page.js`, `(app)/hackathons/my/page.js`
  - `(roles)/organizer/*` and `(roles)/judge/page.js`, using the shared `RoleShell` (the generalised admin shell)
  - `(admin)/admin/(shell)/roles/page.js`

## Data
| Collection | Shape | Key indexes |
|---|---|---|
| `hackathons` | `{title, summary, description, location, mode, teamSize:{min,max}, registrationClosesAt, startsAt, endsAt, criteria[{id,name,max}], rounds[{id,name,brief,dueAt,status,results?}], organizerIds[], judgeIds[], status: draft\|published\|archived, version, createdAt, updatedAt}` | `{status, registrationClosesAt}`, `organizerIds`, `judgeIds` |
| `hackathonRegistrations` | `{hackathonId, teamId, teamName, leadId, memberIds[], status: pending\|approved\|rejected, createdAt, decidedAt, decidedBy}` | `{hackathonId, teamId}` unique, `{hackathonId, status}`, `memberIds` |
| `hackathonEntrants` | `{hackathonId, userId, registrationId}` | `{hackathonId, userId}` unique |
| `hackathonSubmissions` | `{hackathonId, roundId, registrationId, demoLink, deckLink, notes, submittedBy, submittedAt}` | `{roundId, registrationId}` unique |
| `evaluations` | `{hackathonId, roundId, registrationId, judgeId, scores{critId:int}, feedback, status: draft\|submitted, updatedAt, submittedAt}` | `{roundId, registrationId, judgeId}` unique |

- `round.results`: `{publishedAt, standings[{registrationId, teamName, total, rank}], breakdown{registrationId:{critId:avg}}, feedback{registrationId:[text]}}`.
- A rejected registration releases its `hackathonEntrants` rows, in a transaction.

## Expected evaluations
`judgeIds.length × submissions in the round` (approved registrations only). Publishing checks that the submitted count equals that number.

## Checks
- Vitest (replica set):
  - role grant (admin only)
  - create validation (date order)
  - non-organizer 403
  - register: size bounds, team lead only, one team per member under concurrency
  - submit: round must be open, before due, approved only
  - judge: assignment required, score bounds, lock after submit
  - publish blocked until complete; averages, ranks and ties
  - student result view
- Manual: guards, build.

## Implementation notes
- `AdminShell` is now shared by admin, organizer and judge areas. Each passes its own role badge, nav and home. Organizer and judge pages live in the `src/app/(roles)/` route group.
- Organizer access means the global `organizer` (or `admin`) role, which is checked in the layout. **Every** organizer action re-checks `organizerIds` on the hackathon (admins may manage any). Judge access is per hackathon (`judgeIds`); `/judge` lists only assigned work.
- Conflicts of interest are refused both ways: a judge can't be on a registered team, and a team member can't be assigned as a judge.
- After publishing, criteria weights, the round list and team size are locked. Text and the due dates of upcoming rounds can still change.
- `/hackathons` is now member-only: `PROTECTED_PREFIXES` covers `/hackathons`. `/explore` keeps the public listing and links to the member detail page, which goes through login when signed out.
- A rejected team can't re-register for the same hackathon (unique `{hackathonId, teamId}`). Its members are released and can register with another team.
- Deck **uploads** wait for storage. Until then submissions take https deck and demo links (checked: https only, no credentials).
- The `/organizer/switch` GET handler powers the "Current event" selector without JavaScript.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 58/58. The new `tests/hackathons.test.js` (replica set) covers:
  - Organizers and permissions:
    - granting the organizer role by email, with an audit entry
    - only organizers can create
    - another organizer gets 403, an admin can manage any
  - Date validation: order, rounds inside the window, team size.
  - Registration:
    - team size bounds; only the lead can register
    - **two teams sharing a member registering at once → exactly one succeeds**
    - rejection releases members
  - **Full workflow** (pending → approved → submit, resubmit, other-member submit):
    - outsider → 403, closed round → 409
    - judging needs a judge; a team member can't be assigned as a judge
    - an unassigned judge → 403, scores out of range → 400, an incomplete submit → 400
    - draft then submit; a submitted evaluation is locked
    - publishing is blocked at 3/4 evaluations and succeeds at 4/4
    - averages and a tie at rank 1, the student breakdown and anonymous feedback, an audit entry
  - Ranking with ties: 1, 1, 3.
- Production build against the live database ✅:
  - `/hackathons*`, `/organizer*`, `/judge` and `/admin/roles` redirect to login when signed out.
  - Every new API returns 403 cross-origin and 401 for a valid body without a session.
  - `/explore` still shows the honest empty state.
- **Pending**:
  - Signed-in visual checks at 1280 and 375 px.
  - A live multi-account run of the workflow, which needs SMTP for student accounts.
