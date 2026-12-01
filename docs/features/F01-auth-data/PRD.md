# F01 Data + auth boundary — PRD

**User / goal**: A student with an approved college email registers after proving the email; anyone can log in/out and recover a password; an operator creates the first owner without seeded data.

**Scope**: MongoDB connection + indexes; Better Auth sessions; registration challenge (send / verify / complete); login, logout, forgot/reset password; college request submission; operator owner setup; route guards using real sessions.

## Flow
1. Student enters college email → Send code. Server normalizes (trim, lowercase), extracts domain, matches an **approved** college domain exactly. Match → challenge created, code emailed, college name returned. No match → `unknown_domain`, UI offers "College not listed?".
2. Student enters 6-digit code → Verify email (server). Then mobile (optional) + password → Complete registration → signed in → `/profile/setup`.
3. Login with email/password; wrong credentials give one generic message.
4. Forgot password: request code by email → enter code + new password; all sessions revoked.
5. College not listed: official name, website, email domain → pending request for admin (F02). Approval does not verify any student.
6. Operator runs `npm run owner:setup -- --email <addr>` → one-time link (30 min) → owner sets name + password.

## States
DB missing → 503 + inline message, input kept. Email missing → "Email delivery isn't configured" (no code is created). Throttled → wait time. Expired/attempts exceeded → request a new code.

## Acceptance criteria
1. Codes are stored hashed, expire in 10 min, max 5 attempts, resend after 60 s; per-IP and per-email rate limits.
2. Registration cannot complete without a server-verified challenge for the same email; college is set from the challenge, never from client input.
3. Duplicate email registration is rejected; concurrent completes create one user (unique index).
4. Sessions are HTTP-only cookies, `secure` in production, expire, and are revoked on logout/password reset.
5. Owner setup refuses when an owner already exists; token is single-use, hashed, expires.
6. Every endpoint returns 503 without `MONGODB_URI`; email-dependent endpoints return 503 `email` without SMTP config.
7. No code, password, token or session value is logged.
