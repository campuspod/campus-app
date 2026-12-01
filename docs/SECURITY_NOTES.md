# Security notes

What's enforced today, where, and what's known to be open. Reviewed against the code on 2026-12-01.

## Authentication
- **Better Auth** handles email + password:
  - scrypt password hashes
  - passwords of 10–128 characters
  - HTTP-only session cookies, `__Secure-` and `Secure` in production
  - 7-day sessions, refreshed daily
  - its own DB-backed rate limiter
- **Registration** needs a code sent to an email whose domain exactly matches an **admin-approved** college (`challenges.js`):
  - the code is stored hashed
  - it expires after 10 minutes
  - 5 attempts
  - 60 s resend throttle
- The college is locked onto the account. `collegeId`, `roles`, `mobile` and `facultyCollegeId` are `input: false` in Better Auth.
- **Login**: one message for any failure. Limits are 20 per 15 min per IP and 8 per 15 min per email.
- **Password reset**: the request never reveals whether an account exists. A successful reset revokes every session.
- **Owner**: created only by the operator CLI, with a single-use token (hashed, 30-minute TTL). Refused once an owner exists.
- **OAuth** is disabled by design: a Google or GitHub account doesn't prove enrolment.

## Authorization
- `src/proxy.js` is only an optimistic redirect for visitors without a cookie. **Every page and handler re-checks on the server.**
- **Route wrappers**:
  - `memberPost`/`getApiUser` → 401 without a session
  - `adminPost`/`getApiAdmin`/`requireAdmin` → 403 without `admin`
- **Service-layer checks** cover role, ownership and scope:
  - organizer of *this* hackathon or event (`organizerIds`), or admin
  - assigned judge (`judgeIds`), with conflict-of-interest blocking
  - team lead/member (`leadId`, `memberIds`)
  - post visibility: same college or a connection
  - messages: connection, request state or current team membership, worked out on every read and write
  - faculty: one college
  - owner-scoped `userId` filters on all learning data
- **Admin role management** grants only `organizer` and `faculty`. `admin` can't be granted through the app.

## Request handling
- **CSRF**: every mutating route checks `Origin`/`Referer` against `Host` (`assertSameOrigin`). Cookies are `SameSite=Lax` (Better Auth default).
- **Validation**: strict zod schemas reject unknown keys. Client-supplied fields that the server owns (author, college, roles, asset IDs) are never accepted.
- **Uploads**:
  - **Images (F18)**: the type is sniffed from the bytes (JPEG/PNG/WebP only; SVG and GIF refused), with a 5 MB cap checked on both the declared and the real size. Uploads are signed server-side to Cloudinary under fixed, user-scoped public IDs. Only re-encoded derivatives are served, which strips EXIF and GPS.
  - **Résumés**: PDF and DOCX are checked by bytes. Only the extracted text is kept.
- **Rate limits**: Mongo-backed fixed windows on every abuse-prone route (see API_DOCUMENTATION.md).
- **Errors**: unexpected failures return a generic 500. Logs carry only route paths, error names and codes, and provider statuses.

## Headers (`next.config.mjs`)
- CSP:
  - `default-src 'self'`
  - `img-src 'self' data: blob:` plus only `https://res.cloudinary.com/<our cloud>/`
  - `connect-src 'self'`
  - `frame-ancestors 'none'`
  - `object-src 'none'`
  - `base-uri 'self'`
  - `form-action 'self'`
  - `'unsafe-inline'` is allowed for scripts, because the App Router has no per-request nonces. Without nonces this is the main residual XSS risk; React escaping is the primary defence.
- Also sent: HSTS (production), `X-Frame-Options: DENY`, `nosniff`, COOP `same-origin`, `Referrer-Policy: strict-origin-when-cross-origin`, and a restrictive `Permissions-Policy`.
- `/api/*` responses are `private, no-store`.
- `/code-runner` has its own sandboxed CSP; it's framed only by the app.
- **Untrusted code is never executed on the server.**
  - Local practice runs in the student's browser, inside a sandboxed iframe.
  - Ranked Submit goes to an external, isolated judge over a bearer token.

## Secrets
- They live only in env (`.env.local`, which git ignores) and are read only in `src/lib/server/*` (`server-only`). `.env.example` has names only.
- `credentials.txt` and `credential.txt` are git-ignored. **Owner action**:
  - delete `credentials.txt`
  - rotate the Atlas user password for the dedicated cluster and the Cloudinary API secret, since both were stored in plain text
- Rotation effects:
  - `BETTER_AUTH_SECRET` signs everyone out and voids pending codes
  - DB credentials: update `MONGODB_URI`
  - `CLOUDINARY_URL`: rebuild if the cloud name changes

## Privacy
- Public pages show no student names. The public leaderboard is colleges only.
- Member, admin and role pages are `noindex` and disallowed in `robots.txt`.
- Other members never see a member's email or mobile (`publicView`).
- Résumé files aren't stored. Notifications expire after 180 days.

## Known gaps and risks
| # | Gap | Risk | Suggested fix |
|---|---|---|---|
| 1 | ~~Better Auth `update-user` accepts a client image URL~~ | **Not reachable (false positive, rechecked 2026-12-01).** `/api/auth/[...all]` allowlists only `get-session` and `sign-out`, so `update-user`, `sign-up/email`, `change-email` and the rest answer 404 (checked on the live server, and covered by `tests/guard-order.test.js`). The allowlist now runs before the readiness check. | — |
| 2 | No automated image moderation | Inappropriate photos stay up until reported | Report → admin removal exists. Add Cloudinary moderation (paid) if needed. |
| 3 | Assets of deleted or removed posts stay in Cloudinary | Storage use; a removed photo stays reachable by its URL if someone saved it | Destroy the asset on admin removal, plus an orphan clean-up job. |
| 4 | `'unsafe-inline'` scripts in the CSP | Weaker XSS containment | Nonce-based CSP (makes every page dynamic). |
| 5 | No `npm audit` record | Unknown dependency CVEs | Run `npm audit --omit=dev` on each release and record the result in the release notes. |
| 6 | No account lockout beyond the rate limits, and no 2FA | Credential stuffing is slowed, not stopped | Optional TOTP (Better Auth plugin) for admin and owner. |
| 7 | ~~The audit log has no viewer~~ | Fixed in F21: a read-only `/admin/audit` (admin only). | — |
| 8 | Live DB currently on a cluster shared with another project | Blast radius of credentials | Move to the dedicated cluster (owner decision; DEPLOYMENT_GUIDE §6). |
| 9 | ~~`adminPost`/`memberPost` validated the body before the session or role~~ | **Fixed 2026-12-01.** Order is now same-origin → session/role → schema. Signed-out callers get 401 and non-admins get 403, with no field details (`tests/guard-order.test.js`). | — |
