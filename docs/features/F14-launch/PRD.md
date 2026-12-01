# F14 Performance and launch checks — PRD

## Goal
Make Campus Pod safe to put in front of real users: hardened headers, graceful failures, measured performance on public pages, an accessibility pass, verified database indexes, and an operator runbook.

## Scope
1. **Security headers:**
   - a Content-Security-Policy (self-only, with no third-party script origins)
   - HSTS in production
   - `X-Frame-Options` / `frame-ancestors 'none'`
   - `Permissions-Policy`, `Referrer-Policy`, `nosniff`
   - `Cross-Origin-Opener-Policy`
2. **Resilience:**
   - root `error.js` and `global-error.js` with a retry button, an honest message, no stack traces, and an error reference (`digest`)
   - a `not-found` page built with SCSS (no inline styles)
   - `GET /api/health` reporting per-service readiness (`database` ping, `auth`, `email`, `uploads`, `judge` as true/false), with no secrets or versions
3. **Performance** (public pages `/` and `/explore`):
   - measured in the built app: LCP, CLS, JS transfer size, image formats
   - target: LCP < 2.5 s and CLS < 0.1 on a desktop run
   - fix anything over budget
4. **Accessibility:**
   - automated axe-core audit (WCAG 2.1 A/AA rules) of the public and auth pages as rendered HTML
   - fix violations
   - manual checks: keyboard focus, one `h1`, landmarks, labelled form fields
5. **Indexes:** run `ensureIndexes` against the live database and confirm every index exists (index creation only, no data).
6. **Launch docs:** `docs/LAUNCH.md`, covering:
   - deploy steps and environment
   - first-run (owner, first college, organizers and faculty)
   - monthly operations (publish standings, award)
   - backups and incident basics
   - the judge contract
   - known limits

## Acceptance criteria
- AC1: Every response carries the headers. The CSP doesn't break any page (no console CSP violations on public, auth and member pages).
- AC2: An error boundary renders on a thrown error. `/api/health` returns 200 with booleans only.
- AC3: Measurements are recorded in the TRD and meet the target, or the gap is explained.
- AC4: Zero automated a11y violations on the audited pages.
- AC5: Live index creation succeeds. The runbook is complete.
