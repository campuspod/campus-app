# Campus Pod — launch & operations runbook

## 1. Deploy
- **Runtime**: Node.js 20+ (tested on 22). Build with `npm ci && npm run build`, run with `npm start`, which serves port 3000. Put it behind a TLS-terminating proxy or platform; HSTS is sent in production.
- **Environment** (server-only; never commit; see `.env.example`):

| Variable | Required for | Notes |
|---|---|---|
| `MONGODB_URI`, `MONGODB_DB` | everything stored | Use a dedicated DB user limited to the `campuspod` database. |
| `BETTER_AUTH_SECRET` | sessions, code hashing | 32+ random bytes. Rotating it signs everyone out and voids pending codes. |
| `APP_URL` | canonical URLs, sitemap, setup links | e.g. `https://campuspod.example` (no trailing slash). |
| `SMTP_URL`, `EMAIL_FROM` | registration and reset codes | Without them, student sign-up returns a clear "email not configured" message. |
| `CLOUDINARY_URL` | profile photos and photo posts (F18) | Optional. Set it **before** `npm run build`: the CSP `img-src` allows only this cloud, and it's computed at build time. |
| `STORAGE_*` | other file uploads (résumé, project and deck files) | Not implemented yet. Those buttons stay disabled. |
| `JUDGE_URL`, `JUDGE_TOKEN` | DSA Submit (and judge runs for C++/JavaScript) | Optional. Must be an isolated runner (see §6). Java/Python Local practice needs no judge: it runs in the student's browser from the static `/runtimes` files. Serve `/code-runner` and `/runtimes/*` with the headers set in `next.config.mjs` and the route (don't strip them at a proxy). |
| `LEARNING_ANALYZER`, `RESUME_MAX_MB` | Personalized Learning | Optional. Defaults `builtin` and `5`. Needs only MongoDB; no storage or AI keys. |

- **After each deploy:**
  1. `npm run db:indexes` creates any new indexes. It's idempotent and writes no data.
  2. `curl -s $APP_URL/api/health` should return 200 with `"database": true`. The other services report `true` or `false` only.
  3. Warm the image cache. The first request for each optimised image is encoded on demand (≈1–3 s once). Load `/` and `/explore` once at desktop and phone width.

## 2. First run (operator)
1. `npm run owner:setup -- --email you@yourdomain.com`. Open the one-time link (valid 30 minutes) and set your name and a password of 10+ characters.
2. **First college**: a student, or you, submits it under "College not listed?" on `/register`. Approve it at `/admin/colleges` and set its **region** under Approved.
3. **People** (`/admin/roles`):
   - Organizers create hackathons and events.
   - Faculty see one college's dashboard.
   - Judges are assigned per hackathon by its organizer.
4. **Content**: `/admin/content` holds the site name and landing copy (draft → preview → publish). Announcements and sponsored placements are optional.
5. **Learning**: `/admin/quizzes` and `/admin/dsa`. Nothing is seeded, so publish real content before announcing.

## 3. Monthly operations
1. **During the month**: Rankings are live and marked provisional.
2. **After the month ends** (IST): go to `/admin/rewards/<YYYY-MM>` and **Publish standings**. This freezes them once; past months, the landing leaderboard and faculty dashboards read the frozen standings.
3. **Award**: publish the month's reward if you haven't already, then **Award** the top **eligible** student (verified college + completed profile). One winner per month. It's audited and the winner is notified.

## 4. Moderation and safety
- Reported posts appear on `/admin` under "Needs review" and at `/admin/moderation`. **Remove** hides a post for everyone; **Dismiss** keeps it. Both are audited.
- Every admin, organizer and moderation action writes to the `auditLog` collection, with actor, action, target and time. Review it read-only at `/admin/audit` (F21).
- **Pause a section** without a deploy at `/admin/features` (F21). Turning one off hides it, refuses its student actions and keeps all its data. Turn it back on to restore it.
- Rate limits are stored in Mongo (`rateLimits`, TTL):
  - sign-in: 20 per 15 min per IP and 8 per 15 min per email
  - codes: 10 per 10 min per IP
  - posts: 10 per hour; comments: 60 per hour; reports: 20 per day
  - connections: 40 per hour
  - team requests: 30 per hour; teams created: 10 per day
  - DSA runs: 20 per 10 min
  - quiz actions: 600 per hour
  - college requests: 5 per hour per IP

## 5. Backups and incidents
- Enable your MongoDB provider's continuous backups or point-in-time restore for the `campuspod` database. **Never restore over a live database without a fresh backup first**, and never clear collections to "reset".
- **Health**: alert when `/api/health` isn't 200. Error pages show a reference (`digest`) that matches the server log line.
- **Secrets**: if `BETTER_AUTH_SECRET` leaks, rotate it. Everyone is signed out and pending codes are voided. If database credentials leak, rotate the DB user password and update `MONGODB_URI`.

## 6. Code runner contract (DSA)
- `POST JUDGE_URL` with `Authorization: Bearer JUDGE_TOKEN` and body `{language, code, timeLimitMs, tests:[{input, expected}]}`.
- Expected response: `{verdict: accepted|wrong_answer|runtime_error|time_limit|compile_error, results:[{ok, actual?}], message?}`, with `results.length` equal to `tests.length`.
- 20 s timeout. Anything malformed or inconsistent is shown to students as a runner error, never as Accepted.
- The runner **must** sandbox untrusted code: no network, CPU, memory and time limits, a read-only filesystem, and a non-root user. Campus Pod never executes code itself.

## 7. Security posture
- **Headers:**
  - CSP is self-only, with `frame-ancestors 'none'`. `'unsafe-inline'` scripts are needed by the App Router without nonces.
  - Also sent: HSTS (production), COOP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`.
- **Session cookies**: HTTP-only, and `__Secure-` in production. Every mutating API checks same-origin, validates with a strict zod schema, and returns `no-store`.
- **Never public**: member, organizer, judge, faculty and admin pages are `noindex` and in `robots.txt`.
- **Public pages**: `/` and `/explore`. The public leaderboard shows colleges only, never student names.

## 8. Known limits (v1)
- Image uploads (profile photo, photo posts) need `CLOUDINARY_URL` (F18). Other file uploads aren't implemented; decks are links.
- Email notifications are disabled until SMTP is configured. In-app notifications work.
- Quiz reminder notifications need a scheduler (not included).
- Live rankings are computed per request. Add caching or precomputation if traffic grows.
- The profile "Posts" tab and a profile visibility setting are deferred.

## 9. Checks
- `npx vitest run --no-file-parallelism`: isolated in-memory databases (207 tests as of 2026-12-01; run serially).
- `npm run a11y` against a running build: axe-core WCAG 2.1 A/AA on public and auth pages.
- `npm run db:indexes`: verifies or creates indexes.

## 10. College data import
- 91 verified colleges from Delhi, UP and Punjab were imported on 2026-11-21. See `data/colleges/README.md`.
- To add more: append rows to `data/colleges/north-india.json`, run `npm run colleges:verify -- <file>`, review the `failed` list, then run `npm run colleges:import -- <file>.verified.json --apply`.
- The import never edits or deletes existing colleges, and it writes a `college.import` audit entry.
