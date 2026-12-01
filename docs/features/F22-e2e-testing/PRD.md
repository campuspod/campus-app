# F22 End-to-end, UI-consistency and security testing: PRD

The owner's "Comprehensive E2E, UI consistency & visual regression testing" brief, delivered in phases. Each phase is executable, runs against an **isolated** database, and ends with a report of what was actually run.

## Non-negotiables (from the brief and CLAUDE.md)
- **No production data.**
  - Every E2E run starts its own in-memory MongoDB replica set on `127.0.0.1` and a production build of the app pointed at it.
  - The run refuses to start if the database URL isn't local.
  - Test-only records (colleges with `.test` domains, `@…e2e.test` users) exist only in that throwaway database, which is discarded when the run ends.
- **Real frontend ↔ backend.**
  - Pages are rendered by the real server.
  - Writes go through the real API routes with real sessions.
  - Nothing is mocked inside the app.
- **No bypasses.**
  - Users sign in through `/api/account/login` and the UI.
  - Roles come from the same `user.roles` the app checks.
  - Feature locks are tested by trying to bypass them.
- **No hidden failures.** No skipped or disabled tests to make a run green. External services that aren't configured are reported as **blocked**, with the reason:
  - SMTP: registration and password-reset codes
  - Cloudinary: in E2E it's deliberately off, so the unavailable state is tested
  - the DSA judge
- **JavaScript only**: specs are `*.spec.js` and the config is `playwright.config.mjs`. The brief's `.ts` names are mapped to `.js` because CLAUDE.md forbids TypeScript.
- **Visual baselines aren't auto-approved.** The first screenshots are review candidates until the owner approves them.

## Phase 1 (this item)
1. Isolated environment, Playwright config, fixtures, helpers.
2. Route and feature coverage matrix (`docs/testing/COVERAGE_MATRIX.md`).
3. Suites:
   - health and route access per role
   - authentication
   - feature flags (bypass attempts)
   - opportunities
   - community feed and moderation
   - teams (create, join, accept)
   - events (organizer → student)
   - profile
   - notifications
   - messages
   - security (IDOR, NoSQL injection, XSS, CSRF, rate limiting)
   - empty-database and no-mock-data checks
   - UI consistency (tokens, overflow at 10 viewports, light/dark)
   - accessibility (axe, WCAG 2.x A/AA)
4. Chromium first. Then Firefox, WebKit and mobile emulation on the smoke set.
5. Fix confirmed bugs with regression tests, and re-run.
6. Report: `docs/testing/E2E_REPORT.md`.

## Later phases
- Quizzes, DSA (Local practice), hackathon judging, rewards, Learning: full UI flows.
- Visual-regression baselines across themes and viewports, after owner review.
- Lighthouse performance runs.
- CI gating.
