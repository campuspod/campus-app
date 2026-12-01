# F06 — TRD

## Files
- `src/lib/shared/team-options.js`: types, work modes, statuses, limits.
- `src/lib/server/teams.js`:
  - `createTeam`, `updateTeam`, `setTeamStatus`, `getTeamView`
  - `discoverTeams(filters)`, `myTeams`
  - `requestToJoin`, `myRequests`, `withdrawRequest`
  - `decideRequest` (transaction), `removeMember`, `leaveTeam`
- `src/lib/server/schemas.js`: `teamSchema`, `teamActionSchema`.
- APIs (memberPost):
  - `POST /api/teams` (create)
  - `POST /api/teams/[id]` `{action: update|close|reopen|request|withdraw|accept|decline|remove|leave, …}`
- Pages under `src/app/(app)/teams/`:
  - `page.js` (tabs via `?tab=`)
  - `new/page.js`
  - `[id]/page.js`
  - `[id]/edit/page.js`
- Components in `src/components/teams/`: `TeamForm` with preview, `TeamArt`, `TeamCard`, `JoinRequestForm`, `LeadPanel`.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `teams` | `{name, type, summary, about, workMode, commitment, status: recruiting\|paused\|closed, roles[{id, title, skills[], skillsLower[], openings, contribution}], members[{userId, roleTitle, lead:boolean, joinedAt}], memberIds[], leadId, collegeId, createdAt, updatedAt, version}` | `{status, updatedAt}`, `memberIds`, `roles.skillsLower` |
| `teamRequests` | `{teamId, roleId, roleTitle, userId, message, status: pending\|accepted\|declined\|withdrawn, createdAt, decidedAt, decidedBy}` | `{teamId, userId}` unique partial (pending), `{userId, createdAt}`, `{teamId, status}` |

- `openings` is the number of seats still open. Accepting decrements it.

## Accept (transaction)
1. `teamRequests.findOneAndUpdate({_id, teamId, status:"pending"} → accepted)`. A miss → 409.
2. `teams.updateOne` with:
   - `{_id, leadId: actor, status ≠ closed, memberIds ≠ user, "roles.id": roleId, size < 12}`
   - `$inc` the role's openings by −1 using `arrayFilters` (`openings ≥ 1`)
   - `$push` the member
   - `$addToSet` to `memberIds`
3. A miss in step 2 → abort and 409 (role full, already a member, team closed, or not the lead).

## Discover query
- `status: "recruiting"` and `roles.openings ≥ 1`.
- Optional filters: `type`, `workMode`, and `roles.skillsLower = skill`.
- `q` is matched as an escaped case-insensitive substring against `name`, `summary`, `roles.title` and `roles.skills`.
- Limit 50, sorted by `updatedAt` descending.

## Checks
- Vitest:
  - schema limits
  - create → lead
  - request rules (profile required, duplicate pending, already a member)
  - accept fills a seat; concurrent accepts never overfill
  - decline, withdraw, leave, remove
  - non-lead → 403
  - discover filters
- Manual: guards, build, layout.

## Implementation notes
- "Find a team" in the app nav now links to `/teams` and stays highlighted on every sub-page.
- The S09 "Commitment" filter is a **work mode** filter instead, because commitment is free text (S10 shows it as a text field). Skill is matched exactly and case-insensitively.
- When a member leaves or is removed, the role's opening is **not** restored automatically. The lead raises openings from Edit team. This avoids reopening a role the lead meant to close.
- Closing a team declines all pending requests (`reason: "team_closed"`). Reopening sets the status to "Not recruiting", so the lead chooses when to recruit again.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 51/51. The new `tests/teams.test.js` runs on a throwaway `MongoMemoryReplSet` and covers:
  - schema: skill deduplication, enums, role, skill and opening limits
  - the creator becomes the lead, and creating requires a profile
  - request rules: duplicate, already a member, no profile, unknown role
  - accept fills the seat and decrements openings; a non-lead gets 403; a second decision → 409
  - a full role refuses requests and drops out of Discover
  - **5 concurrent accepts on a 1-opening role → exactly 1 member added**
  - decline, withdraw, leave; the lead can't leave; a non-lead remove → 403
  - closing declines pending requests and blocks new ones
  - edits are lead-only, version-checked (stale → 409), and keep role ids
  - Discover filters (text, type, skill, work mode), with regex input treated literally
- Production build against the live database ✅:
  - All `/teams*` pages redirect to login when signed out.
  - `/api/teams` and `/api/teams/[id]` return 401 without a session, 403 cross-origin, and 400 for an unknown action.
- **Pending**: the signed-in visual check at 1280 and 375 px, and the multi-student flow. Both need student accounts, which need SMTP.
