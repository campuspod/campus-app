# API documentation

Every API is a Next.js route handler under `src/app/api`. It's generated from the code as of 2026-12-01: 54 route files (F21 added `/api/admin/features`). Pages (Server Components) read data directly through `src/lib/server` loaders, so most reads have no JSON endpoint. The APIs below are mostly **writes**.

## Conventions

| Topic | Rule |
|---|---|
| Auth | Better Auth session cookie (HTTP-only; `__Secure-` in production). No bearer tokens for browsers. |
| CSRF | Every mutating route calls `assertSameOrigin()`: `Origin` (or `Referer`) host must equal `Host`. Otherwise 403 `bad_origin`. |
| Body | JSON (`Content-Type: application/json`) validated by a **strict** zod schema from `src/lib/server/schemas.js` (unknown keys rejected). Uploads are `multipart/form-data`. |
| Action routes | Many routes take one `POST` with a discriminated `action` field instead of several verbs (listed per route). |
| Errors | `{"error": {"code", "message", "fields"?, "service"?}}`. `fields` maps a field path to its message. |
| Status codes | 400 `validation_failed`/`invalid_json`/`invalid_upload`, 401 `unauthenticated`, 403 `forbidden`/`bad_origin`, 404 `not_found`, 409 conflicts (state or duplicates), 413 `too_large`, 415 `unsupported_media_type`/`unsupported_type`, 429 `rate_limited` (+ `Retry-After`), 500 `server_error` (no details), 502 `upload_failed`, 503 `service_unavailable` with `service`. |
| Caching | All `/api/*` responses send `Cache-Control: private, no-store`. |
| Readiness | A missing dependency returns 503 `service_unavailable` naming it (`database`, `auth`, `email`, `images`, `learning`, `judge`). Nothing returns fake success. |

**Guards** used below:
- **public**: same-origin check only
- **member**: signed-in user
- **admin**: role `admin` (owners hold `admin`)

"Service check" means the role or ownership is enforced inside `src/lib/server/<module>.js` (organizer of *this* hackathon, member of *this* team, and so on), not only by the wrapper.

## Health

| Method + path | Guard | Notes |
|---|---|---|
| `GET /api/health` | public | `200 {ok:true, services:{database, auth, email, uploads, images, judge}}`, or 503 when the DB ping fails. Booleans only, never configuration values. |

## Account (Better Auth + custom flows)

| Method + path | Guard | Body (schema) | Rate limit | Notes |
|---|---|---|---|---|
| `GET/POST /api/auth/[...all]` | Better Auth | — | Better Auth: 60/min, stored in DB | Better Auth's own handler (session, sign-out, …). |
| `POST /api/account/register/send-code` | public | `{email}` (`sendCodeSchema`) | 10 / 10 min / IP | Email domain must match an **approved** college. Sends a 6-digit code (needs `email`; 503 otherwise). 60 s resend throttle. |
| `POST /api/account/register/verify-code` | public | `{email, code}` | 30 / 10 min / IP | 5 attempts, 10-minute expiry. |
| `POST /api/account/register/complete` | public | `{email, password, mobile?}` | — | Only after a verified challenge. Creates the account with the college locked (`user.collegeId`). |
| `POST /api/account/login` | public | `{email, password}` | 20 / 15 min / IP; 8 / 15 min / email | Sets the session cookie. Returns `{next:"/home"}`. Same message for any failure. |
| `POST /api/account/logout` | public (session) | — | — | Clears the session. |
| `POST /api/account/password/request` | public | `{email}` (`resetRequestSchema`) | 10 / 15 min / IP | Sends a reset code. The response never reveals whether the email exists. |
| `POST /api/account/password/reset` | public | `{email, code, password}` (`resetSchema`) | 30 / 15 min / IP | Revokes every session of that user. |
| `POST /api/account/oauth` | public | `{provider: google\|github}` | — | Always 503 by design: college email is the proof of enrolment. |
| `POST /api/setup/owner` | one-time token | `ownerSetupSchema` | 10 / 15 min / IP | Completes the CLI-issued owner link (`npm run owner:setup`). Refuses if an owner exists. |
| `POST /api/college-requests` | public | `{name, website, domain}` | 5 / h / IP | "College not listed?" request. One pending request per domain. |

## Profile, connections, notifications

| Method + path | Guard | Body | Rate limit | Notes |
|---|---|---|---|---|
| `POST /api/profile` | member | `{values:{name, program, gradYear, city, about, github, linkedin, skills[], achievements[], projects[], certificates[]}}` | — | Own profile only (`_id = userId`). |
| `POST /api/profile/photo` | member | multipart `file` (JPEG/PNG/WebP ≤ 5 MB, type checked from bytes) | 20 / h | F18. Uploads to Cloudinary `campuspod/avatars/<userId>` (overwrite) and sets `user.image`. `200 {image}`. Needs `images`. |
| `DELETE /api/profile/photo` | member | — | — | Unsets `user.image` and destroys the asset (best effort). |
| `POST /api/connections` | member | `{action: request\|accept\|decline\|withdraw\|remove, userId}` | 40 / h | One document per pair. Only the recipient can accept or decline. |
| `POST /api/notifications` | member | `{action: read\|readAll\|prefs, …}` | — | Own notifications only. `prefs.email` can't be enabled without `email`. |

## Feed

| Method + path | Guard | Body | Rate limit | Notes |
|---|---|---|---|---|
| `POST /api/posts` | member | `{kind: text\|code\|achievement\|poll, text, code?, achievement?, poll?}` | 10 / h (shared) | `kind: photo` is rejected here. |
| `POST /api/posts/photo` | member | multipart `file`, `text?` (≤ 1000), `alt?` (≤ 200) | 10 / h (shared `post:user`) | F18. Upload and post are always the caller's own. `201 {id}`. |
| `POST /api/posts/[id]` | member + visibility | `{action: like\|unlike\|vote\|comment\|deleteComment\|delete\|report, …}` | like 300/h, comment 60/h, vote 120/h, report 20/day | Every action re-checks that the viewer can see the post (same college or connection). Delete applies to your own post only; it's a soft delete. |

## Teams

| Method + path | Guard | Body | Rate limit | Notes |
|---|---|---|---|---|
| `POST /api/teams` | member | `{values}` (`teamCreateSchema`) | 10 / day | The creator becomes the lead. |
| `POST /api/teams/[id]` | member + service check | `{action: update\|close\|reopen\|request\|withdraw\|accept\|decline\|remove\|leave, …}` | requests 30 / h | Only the lead can update, close, reopen, accept, decline or remove. `update` uses optimistic `version`. |

## Events

| Method + path | Guard | Body | Notes |
|---|---|---|---|
| `POST /api/organizer/events` | member + organizer role | `{values}` (`eventCreateSchema`) | Draft event. The creator goes into `organizerIds`. |
| `POST /api/organizer/events/[id]` | organizer of this event or admin | `{action: update\|publish\|cancel, …}` | `update` is versioned. Cancelling notifies the registrants. |
| `POST /api/events/[id]` | member | `{action: register\|cancel}` | 60 / h. Capacity and the closing time are enforced atomically. |

## Hackathons

| Method + path | Guard | Body | Notes |
|---|---|---|---|
| `POST /api/organizer/hackathons` | member + organizer role | `{values}` | Creates a draft with rounds and criteria. |
| `POST /api/organizer/hackathons/[id]` | organizer of this hackathon or admin | `{action: update\|publish\|archive\|round\|publishResults\|approve\|reject\|addJudge\|removeJudge, …}` | Round state machine. Judging needs at least 1 judge. Results publish only when every evaluation is in. A judge can't be on a competing team. |
| `POST /api/hackathons/[id]` | member (team lead or member) | `{action: register\|submit, …}` | 30 / h per action. `register` covers the whole team. `submit` takes links (demo, deck), plus notes. |
| `POST /api/judge/evaluations` | judge assigned to that hackathon | `{submissionId, scores{criterionId:int}, feedback?, submit}` | Draft or final scores. Only assigned judges, and only rounds in `judging`. |

## Quizzes, DSA, rankings, rewards

| Method + path | Guard | Body | Notes |
|---|---|---|---|
| `POST /api/quizzes/[id]` | member | `{action: start\|answer\|submit, …}` | 600 / h. One attempt per quiz. Deadline enforced on the server. Correct answers stay hidden until review. |
| `POST /api/dsa/[id]` | member | `{action: draft\|run\|submit\|attempt, …}` | draft 600 / h, run 20 / 10 min, attempt 120 / 10 min, attempt start 10 / h. `run`/`submit` need `judge` (503 otherwise). Proctored attempts are server-tracked. |
| `POST /api/admin/rewards/[period]` | admin | `{action: save\|publish\|publishStandings\|award, …}` | Freezes the month's standings once. Awards one eligible winner. Audited. |

## Personalized Learning (F15)

All member-only and owner-scoped (`userId` on every document). Most need `learning` readiness.

| Method + path | Body | Notes |
|---|---|---|
| `POST /api/learning/resumes` | multipart `file` (PDF/DOCX, ≤ `RESUME_MAX_MB`) | 20 / h. Only the extracted text is stored, never the file. |
| `POST /api/learning/resumes/[id]` | `{action: delete}` | Own résumé. |
| `POST /api/learning/analyses` | `analyzeSchema` | 30 / h. Built-in analyzer, no external calls. |
| `POST /api/learning/analyses/[id]` | `{action: knows\|delete}` | |
| `POST /api/learning/drafts` | `{action: create, …}` | Résumé builder draft. |
| `POST /api/learning/drafts/[id]` | `{action: save\|apply\|apply_evidence\|undo\|recheck}` | 300 / h. Versioned. |
| `GET /api/learning/drafts/[id]/pdf` | — | PDF of your own draft. |
| `POST /api/learning/evidence` | `evidenceSchema` | 60 / h. |
| `POST /api/learning/modules/[skill]` | `{action: open\|task\|checkpoint}` | |
| `POST /api/learning/sprint` | `{action: start\|task\|local\|evidence\|profile\|end}` | 120 / 10 min. Starts limited to 10 / day. |

## Messages (F16)

| Method + path | Guard | Notes |
|---|---|---|
| `GET /api/messages?kind=direct\|team&id=…` | member | Opens a thread. Access is worked out on every read (connection, request state, or current team membership). Without a query, returns the inbox. |
| `POST /api/messages` | member | `{action: send, kind, id, text}` (≤ 2000) or `{action: accept\|reject, kind: direct, id}`. Sends limited to 30 / min; requests to 20 / day. |

## MVP Kit sections (F24–F29)

| Method + path | Guard | Notes |
|---|---|---|
| `POST /api/revision` | member | `{item, optionId, rating?}`: one recall answer per item per IST day (replay returns the first); 409 `not_due`; answer key returned only after recording. 300 / h. |
| `POST /api/plan` | member | `{action: settings, values}` (explicit `consent: true`), `{action: done, taskId, done}`, `{action: replan}`, `{action: stop}` (deletes own plan data). 120 / h. |
| `POST /api/opportunities` | member | `{action: details, values}`, `{action: track, opportunityId, stage, reason?}` (reason needed for skips/backwards/final changes), `{action: request_verification, opportunityId}`. 120 / h. |
| `POST /api/interview` | member | `{action: start, round, skill?}`, `{action: answer, sessionId, questionId, main, followUp}`, `{action: submit, sessionId, answers?}`, `{action: rate, sessionId, ratings}`. 300 / h. |
| `POST /api/college/placement` | faculty (own college from session) | `{action: preview\|import, csv}` (≤ 200 rows / 200 KB, all-or-nothing, audited), `{action: decide, applicationId, decision: verify\|decline, note}`. 60 / h. |
| `GET /api/account/data` | member, signed in ≤ 15 min ago | JSON export attachment, `no-store`, audited. 5 / h. |
| `POST /api/account/data` | member, signed in ≤ 15 min ago | `{action: delete_learning, confirm: "DELETE"}`, `{action: request_deletion}`, `{action: cancel_deletion}`; audited. |

## Feature flags (F21)

When a student section is turned off at `/admin/features`, its student APIs answer **503** `{"error":{"code":"feature_disabled","service":"feature","feature":"<key>"}}`. Nothing is written. The check runs inside `postRoute`, after the session check and body validation, and directly in `GET /api/messages`, `POST /api/learning/resumes` and `GET /api/learning/drafts/[id]/pdf`.

| Flag | API prefixes |
|---|---|
| `hackathons` | `/api/hackathons` |
| `teams` | `/api/teams` |
| `events` | `/api/events` |
| `messages` | `/api/messages` |
| `quizzes` | `/api/quizzes` |
| `dsa` | `/api/dsa` |
| `learning` | `/api/learning` |
| `opportunities` | `/api/opportunities` |
| `revision` | `/api/revision` |
| `plan` | `/api/plan` |
| `interview` | `/api/interview` |
| `rankings`, `rewards`, `skills` | pages only |

Admin, organizer and judge routes are never flagged.

## Admin (all `adminPost`: same-origin → admin role → schema → audited)

| Method + path | Body | Notes |
|---|---|---|
| `POST /api/admin/features` | `{key, enabled: boolean, version}` | F21. Versioned (409 `stale`), audited as `feature.enable` / `feature.disable`. Returns `{flags, version, changes}`. The audit log itself is read-only at `/admin/audit`, with no API. |
| `POST /api/admin/college-requests/[id]` | `{decision: approve\|reject, name?, reason?}` | Approving creates a college and allows its domain. Transactional with the audit entry. |
| `POST /api/admin/colleges/[id]` | `{region}` | |
| `POST /api/admin/roles` | `{action: grant\|revoke, email, role: organizer\|faculty, collegeId?}` | Only these two roles can be granted. `faculty` needs one approved college. `admin`/`owner` come only from owner setup. |
| `POST /api/admin/content/[key]` | `{action: save\|publish\|discard, …}` | Brand and landing copy: draft → publish. |
| `POST /api/admin/items/[kind]` | create (`announcements`\|`placements`\|`opportunities`) | Opportunities (F20) need an https `applyLink` and `sourceLink`, a type, a work mode, and apply-by (`endsAt`). Students read them through the `/opportunities` pages; there's no student API. |
| `POST /api/admin/items/[kind]/[id]` | `{action: update\|publish\|unpublish\|archive}` | Versioned. Active-item caps apply. |
| `POST /api/admin/quizzes`, `/api/admin/quizzes/[id]` | create; `{action: update\|publish\|archive}` | |
| `POST /api/admin/dsa`, `/api/admin/dsa/[id]` | create; `{action: update\|publish\|archive}` | |
| `POST /api/admin/reports/[postId]` | `{action: dismiss\|remove}` | Moderation. Transactional with the audit entry. |

## Not exposed as an API (by design)
- Reads for pages: Server Components call loaders directly.
- Owner creation: CLI only.
- College import and DSA import: CLI scripts with a verify step.
