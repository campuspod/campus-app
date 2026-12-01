# F02 Admin shell + college approvals — TRD

## Files
- `src/lib/server/admin.js`:
  - `requireAdmin(path)` for pages: redirects to login if signed out, `notFound()` if not an admin.
  - `getApiAdmin(request)` for routes: returns `{user}` or a 401/403 response.
- `src/lib/server/colleges.js`:
  - `listCollegeRequests(status)`, `countCollegeRequests()`
  - `decideCollegeRequest(client, db, {...})`, which runs as a transaction.
- `src/app/(admin)/admin/layout.js`, the shell (`AdminShell`, `SignOutButton`).
- `src/app/(admin)/admin/page.js`, the overview.
- `src/app/(admin)/admin/colleges/page.js`, the queue, plus the `CollegeDecision` client component.
- `src/app/api/admin/college-requests/[id]/route.js`, `POST {decision, name?, reason?}`.
- `src/lib/shared/validators.js` gains a public email domain blocklist, used by `rules.domain`.

## Data
| Collection | Change |
|---|---|
| `collegeRequests` | adds `decidedAt`, `decidedBy` (user id), `reason`, `collegeId` |
| `colleges` | `{name, website, domains:[domain], status:"approved", createdAt, approvedBy, requestId}` |
| `auditLog` | `{at, actorId, action:"college.approve"\|"college.reject", target:{type:"collegeRequest", id}, details:{domain, name, reason?, collegeId?}}`; indexes `{at:-1}` and `{"target.id":1}` |

## Decision algorithm (one transaction, `withTransaction`)
1. Load the request with `_id` and `status:"pending"`. Missing → 404 if it doesn't exist at all, otherwise 409 `already_decided`.
2. Approve:
   - Check the domain isn't on the blocklist (else 422).
   - Check no approved college has this domain (else 409 `domain_taken`).
   - Insert the `colleges` record. The unique partial index on `domains` turns a concurrent approval into a duplicate-key error → 409.
3. Conditional update `{_id, status:"pending"}` → the decided state. A matched count of 0 means another admin decided it first → abort and return 409.
4. Insert the `auditLog` entry.
- Any error aborts everything. Writes use majority write concern.

## API rules
Same-origin check, zod strict body, database readiness (503), admin session (401/403), ObjectId check on the id (404). Responses are `no-store`.

## Rendering
- Admin pages are dynamic (session) and `robots: noindex`.
- Loaders return ok / empty / unconfigured / error.
- Times are shown in `Asia/Kolkata`.

## Checks
- Vitest uses `MongoMemoryReplSet`, because transactions need a replica set. It covers:
  - approve creates a college plus audit entry
  - reject leaves no college
  - a second decision → 409
  - concurrent approvals of the same request and of two requests for the same domain → exactly one college
  - a blocklisted domain is refused
- Manual checks: the 401/403/503 responses, and the layout at 1280 and 375.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 24/24. The new `tests/colleges.test.js` runs on a throwaway `MongoMemoryReplSet` and covers:
  - approve → one college, the request marked approved, one audit entry
  - reject → no college, the reason recorded
  - a second decision → 409 with no extra writes
  - bad or unknown id → 404
  - 6 concurrent approvals → exactly 1 college and 1 audit entry
  - an already-approved domain → 409 `domain_taken` with the request left pending
  - gmail.com → 422 with nothing written
  - counts by status
- Production build against the live `campuspod` database ✅:
  - `/admin` and `/admin/colleges` redirect to login when signed out (307).
  - The decision API returns 401 without a session, 403 cross-origin, and 400 for an unknown `decision`.
  - `POST /api/college-requests` with domain `gmail.com` returns 400 with the domain field error.
- Owner bootstrap ✅: the owner account was created with the one-time link (1 user with role `owner`, setup token marked used). No other data exists.
- **Pending**:
  - The signed-in visual check of `/admin` and `/admin/colleges` at 1280 and 375 px. It needs the owner signed in, and Claude does not enter the owner's password.
  - The non-admin 404, which needs a student account and therefore SMTP.
