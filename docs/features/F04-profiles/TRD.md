# F04 — TRD

## Files
- `src/lib/shared/profile-rules.js`: limits and URL host checks, shared by the client and server.
- `src/lib/server/profiles.js`:
  - `getProfile(userId)`, `getProfileView(viewer, id)`
  - `saveProfile(db, userId, values)` (also syncs `user.name`)
  - `searchMembers(q)`
- `src/lib/server/connections.js`: `connectionState`, `requestConnection`, `respond`, `withdraw`, `removeConnection`, `listConnections`, `mutualCount`.
- APIs, all `POST` with same-origin + zod + session:
  - `/api/profile` `{values}`
  - `/api/connections` `{action: request|accept|decline|withdraw|remove, userId}`
- Pages, in route group `src/app/(app)/(shell)/` with the shared `AppShell` layout:
  - `/home`
  - `/profile/setup`
  - `/profile`, `/profile/[id]`
  - `/connections`
  - `/search`
- `requireUser` in the layout, plus `noindex`.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `profiles` | `{_id:userId, name, program, gradYear, city, about, github, linkedin, skills[], skillsLower[], achievements[{id,title}], projects[{id,title,link,description}], certificates[{id,name,issuer}], updatedAt, completedAt}` | `skillsLower`, `nameLower` |
| `connections` | `{_id, pair:"<minId>:<maxId>", users:[a,b], requester, recipient, status: pending\|accepted, createdAt, respondedAt}` | `pair` unique, `{users, status}` |

- Better Auth's `user.name` is updated when the profile is saved, so the shell shows it. The college comes from `user.collegeId` and can't be edited.

## Connection rules
| Action | Rule |
|---|---|
| request | The target exists and isn't yourself. Insert `{pair, status: pending}`. A duplicate pair key with a pending request **from the other side** auto-accepts it (mutual intent). Any other existing pair → 409. |
| accept / decline | Only the recipient, conditional on `status: pending`. Decline deletes the doc so a new request can be sent later. |
| withdraw | Only the requester, while pending (deletes). |
| remove | Either party, while accepted (deletes). |

- Mutual count: the intersection of both users' accepted peers (aggregation over `connections`).

## Uploads
`isReady("uploads")` is false until `STORAGE_*` is set. The UI shows "File uploads aren't configured yet" and the controls are disabled. A presigned upload pipeline is deferred to whichever item first gets storage credentials. No files are stored locally.

## Checks
- Vitest:
  - profile schema (hosts, limits)
  - `saveProfile` round trip and name sync
  - connection lifecycle and permission errors, concurrent cross-requests → one accepted doc
  - mutual count
  - search escaping
- Manual: guards, build, and a signed-in visual check (needs the owner signed in to the pane).

## Implementation notes
- The member layout is `src/app/(app)/layout.js`. It calls `requireUser`, renders `AppShell` and is `noindex`. `/connections` and `/search` were added to `PROTECTED_PREFIXES`, so the proxy redirects them and `robots.txt` disallows them.
- Registration `complete` now returns `next: "/profile/setup"`. `/home` shows "Finish your profile" until a profile exists.
- The avatar uses initials (no stock or fake photos). The notification bell is shown disabled until F09.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 43/43. The new `tests/profiles.test.js` covers:
  - Schema:
    - social URLs normalised, with the wrong host refused
    - `javascript:` project links refused
    - list, skill and extra-field limits
    - skills deduplicated case-insensitively
  - Profiles:
    - save syncs `user.name`
    - the view never contains email or mobile
  - Search:
    - name prefix and exact skill
    - regex input treated literally
  - Connections:
    - the request / accept / remove flow
    - only the recipient can accept
    - decline and withdraw
    - self → 400, unknown member → 404
    - 4 concurrent cross-requests → exactly one accepted doc
    - mutual count, and the incoming, outgoing and connected lists
- Production build against the live database ✅:
  - `/profile`, `/profile/setup`, `/profile/[id]`, `/connections`, `/search` and `/home` redirect to login when signed out.
  - `/api/profile` and `/api/connections` return 401 without a session, 403 cross-origin, and 400 with field errors for a bad body.
- **Pending**:
  - The signed-in visual check at 1280 and 375 px. It needs a signed-in session in the browser pane.
  - Student-to-student checks, which need SMTP for student accounts.
  - Uploads (photo, resume, files), which need `STORAGE_*`.

## Update (2026-11-21): Explore students
- `/students`, in the sidebar as "Explore students":
  - shows completed profiles, newest first
  - scope: **My college** (default) or **All colleges**
  - search by name prefix or exact skill
  - each card has a connection-state-aware **Connect** button
  - never shows email or mobile
- The top bar search now goes to `/students?scope=all`. The old `/search` redirects there, and profile skill chips link there.
- `/students` is in `PROTECTED_PREFIXES` and `robots.txt`.
