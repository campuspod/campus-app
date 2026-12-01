# Backend architecture

Campus Pod's backend runs inside the Next.js App Router app, not as a separate service. This is the owner's decision of 2026-11-21 (see `docs/ARCHITECTURE.md`). The backend brief suggested Express/Mongoose; that wasn't adopted, because the brief also says to keep the existing stack.

## Stack
- **Runtime**: Node.js 20+ (tested on 22), Next.js 16 App Router, React 19. JavaScript only, no TypeScript.
- **Data**: MongoDB, official driver 7 (`src/lib/server/db.js`). It needs a replica set for transactions; Atlas qualifies.
- **Auth**: Better Auth 1.x with the MongoDB adapter (`src/lib/server/auth.js`). Email + password, scrypt hashes, HTTP-only cookies, 7-day sessions.
- **Validation**: zod 4 (`src/lib/server/schemas.js`, plus the shared rules in `src/lib/shared/validators.js`).
- **External services**: SMTP (nodemailer), Cloudinary (images, F18), an isolated code judge (HTTP). Each is optional and has its own readiness check. See `EXTERNAL_SERVICES.md`.

## Layers

```
Browser
  │  Server Components render pages (reads) ── loaders in src/lib/server/*  ──┐
  │  fetch() for writes ──> src/app/api/**/route.js                           │
  │                            │ wrapper: postRoute / memberPost / adminPost /│
  │                            │          imageRoute / getApiUser             │
  │                            ▼                                              ▼
  │                      service modules (src/lib/server/<feature>.js) ──> MongoDB
  │                            └──> email.js (SMTP) · cloudinary.js · judge.js
```

1. **Pages read directly.** Server Components call loaders that return `{status: "ok"|"empty"|"unconfigured"|"error", data?}`, and the UI renders each through `<StatePanel>`. Most reads have no JSON API.
2. **Writes go through route handlers.** Each one uses a wrapper that applies the same pipeline:
   1. `assertSameOrigin()`: CSRF defence for cookie auth.
   2. Session lookup: `memberPost`/`getApiUser` (401), `adminPost` (403 for non-admins). This runs before the body is read, so outsiders never see validation details.
   3. A strict zod parse of the body. Unknown keys fail.
   4. `requireServices(...)`: 503 `service_unavailable` naming the missing service.
   5. `ensureIndexes(db)`: once per process.
   6. The handler, which calls a service function.
   7. Error mapping: errors carrying `{status, code}` become that response. Anything else becomes a generic 500, and only the error **name** is logged.
3. **Service modules own the rules.** They enforce:
   - role checks (`canOrganize`, `isAdmin`)
   - ownership (`organizerIds`, `judgeIds`, `memberIds`, `authorId`, `userId` filters in every query)
   - college scoping for visibility (posts, rankings)
   - state machines (hackathon rounds, events, attempts)

   Multi-document changes that must agree (approvals, moderation, CMS publish, team membership) use `withTransaction()` and write their `auditLog` entry inside the same transaction.
4. **`server-only`.** Every file in `src/lib/server` imports `"server-only"`, so the build fails if client code imports it. Secrets never reach the browser.

## Module map (`src/lib/server`)

| Area | Modules |
|---|---|
| Plumbing | `db`, `indexes`, `http` (json, apiError, origin check, body parse), `route` (postRoute), `member`, `admin`, `image-route`, `rate-limit`, `readiness` |
| Identity | `auth` (Better Auth, `requireUser`, `hasRole`), `challenges` (email codes), `email`, `roles` |
| Colleges / CMS | `colleges`, `cms`, `content-items` (announcements, placements, opportunities), `settings`, `college-dashboard` |
| Opportunities (F20) | `opportunities` (student reads) |
| Social | `profiles`, `connections`, `posts`, `notifications`, `messages`, `home-rail` |
| Collaboration | `teams`, `events`, `hackathons` |
| Learning & competition | `quizzes`, `dsa`, `dsa-attempts`, `judge`, `rankings`, `rewards`, `learning`, `learning-progress`, `resume-text`, `resume-builder`, `ats-score`, `skill-analyzer`, `sprints`, `pdf` |
| Media | `cloudinary`, `images` (F18) |
| Admin tools | `audit` (read-only audit-log viewer), `features` (feature flags) (F21) |
| Loaders | `loaders` |

## Roles and permissions

| Role | How it's granted | What it adds |
|---|---|---|
| `student` | Registration with a verified college email | Everything member-level. The college is locked at registration. |
| `organizer` | Admin at `/admin/roles` | Create events and hackathons; manage only those in `organizerIds`. |
| judge (not a global role) | Organizer adds an existing account to one hackathon (`judgeIds`) | Score only assigned hackathons, only in `judging`, never their own team. |
| `faculty` | Admin, scoped to exactly one approved college (`facultyCollegeId`) | That college's dashboard and rankings. |
| `admin` | Only the owner setup (`["owner","admin"]`). There's no API to grant `admin`. | Admin area. Every action is audited. |
| `owner` | `npm run owner:setup` CLI, once (it refuses if an owner exists) | First admin. |

- Roles live on `user.roles[]`, which Better Auth marks `input: false`, so the client can't set them.
- `/api/admin/roles` grants and revokes only `organizer` and `faculty`.
- `editor`, listed in `docs/ARCHITECTURE.md`, isn't used anywhere in the code.

## Cross-cutting behaviour
- **Readiness.** `readiness.js` checks each service on its own: database, auth, email, uploads (`STORAGE_*`, not implemented), images (Cloudinary), judge, learning.
- **Feature flags (F21).**
  - `src/lib/shared/features.js` maps 10 student sections to their pages and API prefixes.
  - **Pages** are gated by per-section `layout.js` → `<FeatureGate>`.
  - **APIs** are gated in `postRoute` (plus three direct routes) → 503 `feature_disabled`.
  - **Nav**: `MemberLayout` hides the items of sections that are off.
  - Flags live in `settings._id:"features"`, are versioned, and every change is audited.
- **Rate limits.**
  - Fixed-window counters in `rateLimits`: one atomic `findOneAndUpdate` upsert, TTL cleanup, shared across instances.
  - Keys are per IP for anonymous routes and per user for member routes.
  - Better Auth's own endpoints have their DB-backed limiter (60 per minute).
- **Notifications.** Created in-process by the services (`notify`/`notifyMany`, with dedupe keys). They're in-app only; email notifications aren't implemented.
- **Real-time.** None. Messages poll (4 s for a thread, 12 s for the inbox) while visible.
- **Caching.**
  - Public pages use tagged caching, invalidated on publish.
  - `/api/*` sends `private, no-store`.
- **Logging.** Only route paths, error names and codes, and provider HTTP statuses. Never bodies, emails, codes, tokens, file contents or secrets.
- **No fake data.**
  - No seed scripts, mocks or in-memory fallbacks.
  - The only data imports are verified ones, run by the operator: `colleges:verify → colleges:import`, `dsa:verify → dsa:import`.

## Testing
- `npx vitest run --no-file-parallelism`: 26 files, 207 tests (as of the 2026-12-01 security fixes).
  - Each file starts a throwaway `mongodb-memory-server` replica set.
  - External HTTP (Cloudinary, judge) is stubbed per test.
  - Run serially: parallel runs time out while starting the in-memory replica sets.
- Browser checks for each feature run against a production build with an isolated in-memory database. The results are in each TRD.
