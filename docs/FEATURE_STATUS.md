# Feature status (backend brief → what exists)

Audit date: 2026-11-30. Source: the code in `src/lib/server`, `src/app/api`, the routes under `src/app`, the F00–F17 PRD/TRDs, and the test suite (`npx vitest run --no-file-parallelism`).
The stack stays as built: Next.js App Router route handlers, the MongoDB native driver, Better Auth, zod and SCSS. The brief's suggested Express/Mongoose stack isn't adopted, because the brief itself says to preserve the existing stack.

Legend: **Built**: implemented and covered by isolated tests. **Live-blocked**: the code exists but a missing external service keeps it off on the live site (it shows an explicit unavailable state or a 503). **Partial**: part of the brief section exists. **Missing**: nothing exists yet.

"Signed-in visual check pending" (from `docs/INDEX.md`) means the server logic is tested, but nobody has walked through it in a browser with a real account yet. That pass needs SMTP to register students.

## Brief phase → status

| Brief phase / section | Status | What exists | Gap |
|---|---|---|---|
| 1. Audit | Done (this file) | — | — |
| 2. MongoDB config | Built | `db.js` (lazy client, `MONGODB_URI`/`MONGODB_DB`), `indexes.js` with `ensureIndexes()` and `npm run db:indexes`, `/api/health` reporting `database` | The owner must choose the cluster: `.env.local` `MONGODB_URI` points at a shared cluster (`pdc-database…`, DB `campuspod`). `credentials.txt` has a dedicated `campuspod…` cluster, which is staged as `MONGODB_URI_CAMPUSPOD_CLUSTER` and isn't used. See EXTERNAL_SERVICES.md. |
| 3. Schemas | Built (driver + zod, no Mongoose) | zod input schemas in `schemas.js`; about 45 collections with indexes in `indexes.js` | `DATABASE_SCHEMA.md` doc is missing |
| 4a. Auth (email + password, sessions, logout, reset) | Built, **live-blocked by SMTP** | Better Auth (scrypt, HTTP-only cookies, origin checks); 3-step register (send-code → verify-code → complete); password reset; logout; owner bootstrap CLI | `SMTP_URL`/`EMAIL_FROM` are empty, so no student can register live |
| 4b. RBAC | Built | Roles `student, organizer, judge, faculty, editor, admin, owner`; faculty scoped to one college; every grant writes to `auditLog`; `memberPost`/`adminPost`/`getApiUser` on every API route (audited: all 51 route files gate by session or admin, except `health` and the public auth/registration endpoints) | — |
| 4c. Indian student verification | Partial | Exact college email-domain match against **admin-approved** colleges, plus a verified email code; college locked on the user; "College not listed?" request flow; real colleges only through `colleges:verify` → `colleges:import` | Fallback for students without a college email (student ID card upload + admin review): **missing**, needs uploads. Google/GitHub OAuth route answers 503 by design (college email required). |
| 5a. Profiles + connections | Built (visual check pending) | `profiles.js`, `connections.js`, `/profile`, `/profile/setup`, `/students`, `/connections`, `/search` | Profile photo: **F18, built** (Cloudinary). Résumé, project and certificate files still need `STORAGE_*` |
| 5b. Feed | Built (visual check pending) | Posts, comments, likes, polls, reports + moderation, promotions | Photo posts: **F18, built** (Cloudinary) |
| 6a. Teams | Built (visual check pending) | Discover, create, edit, join requests, team chat (F16) | — |
| 6b. Events | Built (visual check pending) | Organizer CRUD + publish, register, My events | Event banner images: generic art only (needs uploads if wanted) |
| 6c. Hackathons | Built (visual check pending) | Rounds, criteria, team registration + approval, submissions (links), judge assignment, scoring, results | File submissions (decks/zips): **live-blocked by uploads**; links work |
| 7a. Quizzes | Built (visual check pending) | Admin quiz CMS, attempts, review, points | — |
| 7b. DSA | Built; ranked Submit **live-blocked by judge** | 150 original company-tagged problems (verified import), in-browser Java/Python Local practice, drafts, Proctored Mode | `JUDGE_URL`/`JUDGE_TOKEN` needed for ranked verdicts |
| 7c. Rankings | Built (visual check pending) | Snapshots, college rankings, faculty view | — |
| 8a. Rewards | Built (visual check pending) | Monthly reward definitions, candidate review, award winner (admin), student progress | Fulfilment (shipping a prize / coupon codes) is manual and off-platform. There's no payout integration, which is intentional. |
| 8b. Opportunities (internships / jobs) | **Built (F20)** | Admin-posted, with a required official source link. Student board at `/opportunities` with search, type and mode filters, and detail with an off-site Apply. | Saving, application tracking, publish notifications, organizer self-posting (out of scope for v1) |
| 8c. Learning | Built | F15: ATS match, recommendations, modules, Question Practice, résumé builder + PDF, 7-day Placement Sprint | — |
| 8d. Messages | Built (live multi-student check pending SMTP) | F16: DMs, message requests, team chats | Real-time push: polling only (no WebSocket service) |
| 9a. Admin / CMS | Built (visual check pending) | Colleges, college requests, roles, content/brand, announcements, placements, quizzes, DSA, moderation, rewards, opportunities (F20), **audit-log viewer `/admin/audit` (F21)** | — |
| 9b. Notifications | Built (in-app) | `notifications.js`, prefs per category, `/notifications` | Email notifications: the pref exists (`email: false`) but nothing sends them; only auth codes use SMTP. Admin broadcast exists as announcements. |
| 9c. Feature flags | **Built (F21)** | `/admin/features` turns 10 student sections off or on, all on by default. Turning one off hides it from the nav, gates its pages and answers 503 `feature_disabled` on its APIs. Versioned and audited; no data is changed. | Per-college or per-user flags (out of scope) |
| 10. Frontend integration | Built | Every page reads real loaders with `ok/empty/unconfigured/error` states via `<StatePanel>`; no mocks | — |
| 11. Security / performance | Built (signed-in audits pending) | CSP + security headers, same-origin checks, Mongo-backed rate limits (22 routes), zod on every write, `server-only` boundary, 169 tests, a11y audit 0 violations, LCP 0.6 s | Signed-in Lighthouse/a11y pass; a dependency audit (`npm audit`) hasn't been recorded |
| 12. Docs | Built (2026-12-01) | `README.md`, `.env.example`, `docs/`: `ARCHITECTURE.md`, `LAUNCH.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `DEPLOYMENT_GUIDE.md`, `SECURITY_NOTES.md`, `EXTERNAL_SERVICES.md`, this file, and per-feature PRD/TRD | Final report (after the E2E phase) |

## Things that look unfinished but are intentional

- **No seed data**: a fresh database shows empty states everywhere until real colleges, an owner and real users exist (CLAUDE.md rule).
- **OAuth buttons answer 503**: a Google or GitHub account can't prove college enrolment.
- **File uploads off**: `STORAGE_*` was never configured. Since F18, only images are stored, on Cloudinary (profile photos and photo posts). Résumés are parsed in memory and only their text is kept.

## Not verified in this audit

- The live site itself: the owner's `next start` on :3000 wasn't touched.
- Any signed-in browser flow.
