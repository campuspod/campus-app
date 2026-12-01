# F21 Audit-log viewer and feature flags: TRD

## Audit log
- `src/lib/server/audit.js`:
  - `listAudit(db, {action?, before?}, limit = 50)`:
    - reads `auditLog`, sorted by `{at:-1, _id:-1}`
    - `before` is the cursor `"<atISO>_<id>"`, applied as `{$or:[{at:{$lt}}, {at, _id:{$lt}}]}`
    - fetches `limit + 1` rows to know whether more exist
    - looks up actors in `user` (name, email) by valid ObjectId
    - returns `{rows, next}`
  - `auditActions(db)`: `distinct("action")`, sorted.
  - `formatDetails(details)`: one level of `key: value` pairs, each value cut to 120 characters, at most 8 keys. Arrays and objects are JSON-stringified, then cut.
- The page `/admin/(shell)/audit` is a Server Component with `requireAdmin`. `searchParams` carry `action` (checked against the distinct list) and `before` (parsed strictly). There's no write path.
- The existing index `{at:-1}` serves it. An `{action:1, at:-1}` index is added for filtering.

## Feature flags
- `src/lib/shared/features.js`: `FEATURES = [{key, label, pages[], apis[]}]` (the table in the PRD), `featureForPage(pathname)`, `featureForApi(pathname)`, `navHrefToFeature`.
- **Storage** (`settings` `_id:"features"`): `{flags:{<key>: boolean}, version, updatedAt, updatedBy}`. A missing key means **on**.
- `src/lib/server/features.js`:
  - `getFeatureFlags(db)` reads that document directly, so a change takes effect at once. It returns `{flags (all keys filled), version, updatedAt, updatedBy}`. Wrapped in React `cache()` for one read per request.
  - `isFeatureOn(db, key)`.
  - `setFeature(client, db, {key, enabled, version, actorId})`:
    - in a transaction, a versioned upsert (`version` must match; the first write uses version 0)
    - plus an `auditLog` entry `feature.enable` / `feature.disable`
    - a stale version → 409 `stale`
  - `featureOffResponse(db, pathname)`: a 503 `{code:"feature_disabled", service:"feature", message}`, or `null`.
- **Enforcement:**
  - **Pages**: a `layout.js` in each flagged section folder (`hackathons`, `teams`, `events`, `messages`, `quizzes`, `dsa`, `learning`, `practice`, `rankings`, `rewards`, `opportunities`) renders `<FeatureGate feature="…">`. It's a Server Component that shows the "turned off" `StatePanel` instead of children.
  - **APIs**: `postRoute` (used by `memberPost`, `adminPost` and the public routes) calls `featureOffResponse` after the readiness check. Admin paths never match a flag. The routes that don't use `postRoute` call it directly: `GET /api/messages`, `POST /api/learning/resumes`, `GET /api/learning/drafts/[id]/pdf`.
  - **Nav**: `MemberLayout` reads the flags and passes `hiddenHrefs` to `AppShell` → `AppNav`, which filters `STUDENT_NAV`. If the flags can't be read, nothing is hidden; the gates still show the error state.
- **Admin**:
  - `POST /api/admin/features` uses `adminPost` and `featureToggleSchema` (`{key: enum, enabled: boolean, version: int}`).
  - Page `/admin/features`: a list of toggles. Each row has a "Turn off"/"Turn on" button, with a confirm dialog when turning off, and shows the last change.
  - `AdminNav` gets "Feature flags" (`grid` icon) and "Audit log" (`doc` icon).
- **Failure modes:**
  - Database unconfigured: everything reads as on. Pages already show "unavailable".
  - Flag read error: the page gate shows `StatePanel error`. The API gives a generic 500 through `postRoute`.

## Tests (`tests/audit-flags.test.js`, in-memory MongoDB)
- Flags:
  - the defaults are all on
  - toggling writes a version and an audit entry
  - a stale version → 409
  - an unknown key is rejected by the schema
  - `featureOffResponse` matches only that section's API paths; admin, organizer and judge paths never match
  - page mapping (`/learning/x` and `/practice` map to learning)
- Audit:
  - newest-first paging with a stable cursor across equal timestamps
  - the action filter
  - actor lookup, with "System" for non-ObjectId actors
  - `formatDetails` truncation

## Verification (2026-12-01)

### Automated checks
- **Tests**: `npx vitest run --no-file-parallelism` passes 199/199 (192 before, plus 7 in `tests/audit-flags.test.js`).
- **Build**: `NEXT_DIST_DIR=.next-f21 next build` is clean. It includes `/admin/audit`, `/admin/features` and `/api/admin/features`.

### Browser check
Setup:
- Production build on :3021.
- An **isolated in-memory MongoDB** holding one test college, one test-only student and one test-only admin. It was created by a scratch script and discarded afterwards.
- The live database and the owner's :3000 server weren't touched; :3000 `/api/health` still returned 200 afterwards.

**Admin, feature flags** (`/admin/features`):
- All 10 sections showed **On** and "Never changed (on by default)".
- **Turn off Teams** opened a confirm dialog → **Turn off**. The row then showed **Off** and "Last changed 1 Dec 2026, 12:27 am by Test Admin", with the alert "Teams (Find a Team) is now off."

**Admin, audit log** (`/admin/audit`):
- The `feature.disable` entry showed the actor's name and email, "Target: feature teams" and `key: teams`.
- The Action filter lists the actions that exist. An unknown `?action=` falls back to all.

**Student, with Teams off**:
- "Find a Team" is gone from the sidebar (12 items).
- `/teams` and `/teams/new` show "This section is turned off right now", with **Go to Home**.
- `POST /api/teams/<id>` with a valid body → **503** `feature_disabled` ("This section is turned off right now. Your data is kept.").
- An *invalid* body → 400, because `postRoute` parses before the flag check.
- `/api/events/...` isn't affected (normal 404 for an unknown event).
- `/admin/audit` and `/admin/features` → 404. `POST /api/admin/features` → 403.

**Turning it back on**:
- A stale version → **409**.
- With the right version: 200, `flags.teams = true`, version 2. `/teams` renders normally again.

**Layout**: at 375 px, `/admin/audit` and `/admin/features` have no horizontal overflow.

**Console**: only the errors from these deliberate negative requests (400, 403, 404, 409, 503).

### Not verified
- The live site still runs the old build, so the owner needs to rebuild and restart.
- Every flag except Teams was covered by the unit tests (path mapping and gate logic), not by a browser check of each one.
