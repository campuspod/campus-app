# F22 End-to-end testing: TRD

## Layout
```
playwright.config.mjs           projects: setup → chromium (+ firefox, webkit, mobile-chrome, mobile-safari on @smoke)
tests/e2e-env/start-db.mjs      in-memory MongoDB replica set on 127.0.0.1:27190 + test-only fixtures + health on :27191
tests/e2e-env/build.mjs         production build into .next-e2e (never the shared .next)
tests/e2e/fixtures.js           test fixtures: per-role storageState, api() helper with same-origin header
tests/e2e/helpers/*.js          ui assertions (overflow, computed style, tokens), axe, env/fixture loader
tests/e2e/setup/auth.setup.js   signs each role in once through /api/account/login; saves storageState
tests/e2e/**/*.spec.js          suites (functional, ui, security, a11y)
tests/.e2e-state/               fixtures + storage states (git-ignored)
test-results/, playwright-report/  artifacts (git-ignored)
```
The existing Vitest suite (`tests/*.test.js`) is unchanged. Vitest only picks up `*.test.js`, and Playwright only picks up `*.spec.js` and `*.setup.js`.

## Isolation
- `start-db.mjs` starts a `MongoMemoryReplSet` (one node, wiredTiger) on port 27190, so transactions work. It inserts the fixtures, then serves `GET /health` on 27191.
  - It's stopped with the run; the data is never persisted.
- The app runs with `next start -p 3197` and `NEXT_DIST_DIR=.next-e2e`:
  - `MONGODB_URI=mongodb://127.0.0.1:27190/?replicaSet=e2e`, `MONGODB_DB=campuspod-e2e`
  - a test-only `BETTER_AUTH_SECRET`
  - `APP_URL=http://localhost:3197`
  - `SMTP_URL`, `EMAIL_FROM`, `CLOUDINARY_URL`, `JUDGE_URL` and `JUDGE_TOKEN` set to empty, so `.env.local` can't turn them on
- The config refuses any `MONGODB_URI` that isn't `127.0.0.1:27190`.
- **Fixtures** (test-only, `.test` domains):
  - two approved colleges
  - students A and B (college A), student C (college B)
  - an organizer (college A)
  - an admin
  - all created with Better Auth `signUpEmail` (scrypt hashes, as in production), then given `collegeId` and `roles`
  - passwords are random per run and written only to `tests/.e2e-state/fixtures.json`
- Records created during a run use unique names (`e2e-<random>`) and disappear with the database.

## Sessions
- The `setup` project signs in each role once and saves `tests/.e2e-state/<role>.json`. This keeps the run under the login rate limits (8 per 15 minutes per email). Only `auth.spec.js` signs in again.
- API calls from specs use the role's cookies plus `Origin: http://localhost:3197`, so they pass the same CSRF check as the browser.

## Running
```powershell
npm run e2e:build     # once per code change
npm run e2e           # chromium: all suites
npm run e2e:smoke     # chromium + firefox + webkit + mobile emulation, @smoke only
npx playwright show-report
```

## Verification
See `docs/testing/E2E_REPORT.md`, which records the actual counts from each run.

## Verification (2026-12-01)
- Final run: 638 executed tests, 636 passed, 2 failed, 0 skipped. Breakdown:
  - Vitest: 207/207
  - Chromium: 289/291
  - Firefox: 35/35
  - Mobile Chrome: 35/35
  - WebKit: 35/35 (over HTTPS)
  - Mobile Safari: 35/35 (over HTTPS)
- The 2 failures are the open BUG-E2E-A11Y-06 (brand-orange CTA contrast), which waits on an owner decision.
- Bugs found and fixed: UI-01, UI-02, UI-03, A11Y-01 to A11Y-05, RANK-01, API-01, plus SEC-09, which was found earlier.
- Each fix has a regression test in the suites above.
- **Changes to the test environment during the run:**
  - Each browser now runs on its own fresh database (`tests/e2e-env/run-all.mjs`).
  - WebKit and Safari run behind a test-only HTTPS proxy (`tests/e2e-env/https-proxy.mjs`), because WebKit drops `Secure` cookies on `http://localhost`.
  - Navigation waits for the network to go idle before typing, so input isn't lost to hydration.
- Report: `docs/testing/E2E_REPORT.md` and `docs/testing/Campus-Pod-Test-Report.xlsx`.
