# F01 Data + auth boundary — TRD

## Files
- `src/lib/server/db.js` (cached `MongoClient`, `getDb()` → `Db | null`), `indexes.js` (`ensureIndexes()` once per process)
- `src/lib/server/auth.js` (lazy Better Auth with `mongodbAdapter`, `getSession()`, `requireUser()`)
- `src/lib/server/email.js` (nodemailer; `emailReady()`)
- `src/lib/server/challenges.js` (create / verify / consume email challenges)
- `src/lib/server/rate-limit.js` (Mongo-backed fixed window, TTL index)
- `src/app/api/auth/[...all]/route.js`, `src/app/api/account/**`, `src/app/api/college-requests/route.js`
- `scripts/owner-setup.mjs`, `src/app/setup/owner/page.js`, `src/app/api/setup/owner/route.js`

## Collections and indexes
| Collection | Key fields | Indexes |
|---|---|---|
| `user`, `session`, `account`, `verification` | Better Auth (+ `collegeId`, `roles[]`, `mobile`) | Better Auth defaults; `user.email` unique |
| `colleges` | `name`, `domains[]`, `website`, `status: approved` | `domains` unique (partial: status approved) |
| `collegeRequests` | `name`, `website`, `domain`, `status`, `submittedAt` | `{domain,status}`; unique pending per domain |
| `emailChallenges` | `email`, `purpose`, `codeHash`, `attempts`, `expiresAt`, `verifiedAt`, `collegeId` | `{email,purpose}` unique; TTL `expiresAt` |
| `rateLimits` | `key`, `count`, `expiresAt` | `key` unique; TTL |
| `ownerSetup` | `tokenHash`, `email`, `expiresAt`, `usedAt` | TTL |

## API + permission rules
- Same-origin check on every cookie-auth POST; zod schemas; JSON only; `no-store`.
- `send-code`: rate 5/10 min per IP, resend ≥ 60 s per email; requires DB + email. Response returns college name only (no IDs).
- `verify-code`: constant-time hash compare, attempts++ atomically (`findOneAndUpdate` with `attempts < 5`).
- `complete`: requires verified challenge < 30 min old; atomic consume (`findOneAndDelete`) then `signUpEmail`; sets `emailVerified`, `collegeId`, `roles:["student"]`.
- Login via `auth.api.signInEmail` (returns cookies). Logout via `signOut`.
- Password reset: challenge purpose `reset`; on success `setPassword` + revoke all sessions. Unknown email returns the same 200 (no enumeration).
- Owner setup: `npm run owner:setup -- --email <addr>` (reads `.env.local`) refuses if any user has role `owner`; stores `ownerSetup {_id:"owner", email, tokenHash(sha256), expiresAt:+30 min, usedAt:null}` and prints `<APP_URL>/setup/owner#<token>`. The token is in the URL fragment, so it never reaches server logs or referrers. `POST /api/setup/owner {token,name,password}` claims the doc atomically (`usedAt:null`, unexpired, hash match), rechecks that no owner exists, then creates the account (or grants roles to an existing account with that email without changing its password). Roles: `["owner","admin"]`, email marked verified because the operator attested it. No college is required.

## Failure / retry
Duplicate complete → challenge already consumed → 409. Email send failure → challenge deleted, 502 `email_failed`.

## Checks
Vitest (`npm test`) runs against a throwaway `mongodb-memory-server` instance that only tests use: challenge verify, attempt cap, expiry, resend throttle, single-use consume under concurrency, rate limit, validators. A live check needs `MONGODB_URI` + SMTP.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 16/16 pass (challenge hashing, verify, attempt cap, expiry, resend throttle, purpose isolation, single-use consume with 8 concurrent completes giving 1 success, rate limit, validators). Runs on a throwaway `mongodb-memory-server`.
- Without DB ✅: all `/api/account/*`, `/api/college-requests` and `/api/setup/owner` return 503 for valid input, 400 with field errors for invalid input, and 403 for cross-origin requests. `/api/auth/sign-up/email` is not exposed. `npm run owner:setup` exits with a clear message when `--email` or `MONGODB_URI` is missing.
- Visual ✅ `/setup/owner`: without a link it shows guidance; with a link it removes the token from the address bar, shows the form, and on submit shows the inline unavailable notice with input kept. `noindex, nofollow`, `no-referrer`.
- **Not run (needs credentials)**: Better Auth sign-up, sign-in and sign-out against real MongoDB; SMTP delivery; owner setup end to end. The owner lands on `/admin`, which doesn't exist until F02.

## Live database check (2026-11-21)
- `.env.local` now sets `MONGODB_URI` (owner-supplied cluster) with `MONGODB_DB=campuspod`, a separate database on that cluster. The URI's default `pixie_crm` database is not read or written.
- ✅ Connected and pinged. `ensureIndexes` created `user`, `colleges`, `collegeRequests`, `emailChallenges`, `rateLimits` and `ownerSetup` with their indexes, and every collection has 0 documents. Nothing was seeded.
- ✅ Production build against the database: `GET /api/auth/get-session` returns `null` (200), Better Auth is live. `/explore` and the landing leaderboard show their real empty states ("No open hackathons yet", "No standings have been published yet"), not "unavailable".
- ✅ `send-code` returns 503 `email`, because SMTP is still not configured.
- Still pending: SMTP (`SMTP_URL`, `EMAIL_FROM`) for registration and reset codes; owner setup end to end (`npm run owner:setup -- --email <owner>`).
