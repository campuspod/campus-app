# F12 — TRD

## Files
- `src/lib/shared/periods.js`: `periodOf(date)` (IST `YYYY-MM`), `periodRange(period)`, `periodLabel`, `recentPeriods(n)`.
- `src/lib/server/rankings.js`:
  - `computeStudentPoints(db, period)`
  - `studentStandings(db, viewer, {period, scope})`, `collegeStandings(db, period)`
  - `rankingPlatformStats(db)` (live counts of verified-college students and approved colleges; 3 ranking levels)
  - `publishStandings(client, db, admin, period)`, `latestPublished`
- `src/components/rankings/RankingFilters.jsx`: client `Period` & `Scope` selector bar with URL search-param navigation (`router.push`), `<noscript>` fallback, and `HowPointsModal` trigger.
- `src/components/rankings/HowPointsModal.jsx`: native `<dialog>` popup displaying `Quizzes`, `Company DSA`, and `Monthly Ranking` scoring rules with focus restore, Escape key, and backdrop close.
- `src/components/rankings/RankingsBannerArt.jsx`: thin geometric/editorial wave & vector trophy SVG for the `/rankings` hero banner (dual-theme CSS vars).
- `src/components/rankings/rankings-view.module.scss`: isolated dual-theme styles for `/rankings` (leaves `rankings.module.scss` untouched for `/rewards`).
- `src/components/app/AppHeaderTheme.jsx` & `AppShell.module.scss`: enables `ThemeToggle` and `[data-themed="true"]` dual-theme shell tokens on `/rankings`.
- `src/lib/server/rewards.js`:
  - `saveReward`, `publishReward`, `listRewards`, `getReward`
  - `reviewCandidates`, `awardWinner`
  - `myRewardProgress(viewer, period)`
- APIs (admin):
  - `POST /api/admin/rewards/[period]` `{action: save|publish|publishStandings|award, …}`
- Pages:
  - `(app)/rankings/page.js`, `(app)/rewards/page.js`
  - `(admin)/admin/(shell)/rewards/page.js`, `(admin)/admin/(shell)/rewards/[period]/page.js`

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `rankingSnapshots` | `{period, kind: student\|college, scope: "india"\|"college:<id>", status: "published", periodLabel, rows[{rank, userId?, collegeId?, name, quiz?, dsa?, points}], publishedAt, publishedBy}` | `{period, kind, scope}` unique, `{status, kind, scope, publishedAt:-1}` |
| `rewards` | `{_id: period, title, description, eligibility, status: draft\|published, winner?{userId, name, points, rank, awardedAt, awardedBy}, updatedAt}` | `_id` |

## Points computation (live)
1. Quiz: `quizAttempts {status: submitted, submittedAt in range}` → `$group userId, sum(score) × 10`.
2. DSA: `dsaSubmissions {kind: submit, verdict: accepted}` → first acceptance per `(userId, problemId)` (`$min createdAt`), filtered to the range → join `dsaProblems.difficulty` → weights 20 / 40 / 80.
3. Merge, join `user {name, collegeId}` and `profiles.name`, keep only users with a `collegeId` whose college is approved, then sort and rank with ties.

## Checks
- Vitest:
  - period helpers (IST boundaries)
  - points: quiz ×10, DSA first acceptance only, weights, out-of-period ignored, no college → excluded
  - ranking ties
  - college totals
  - publish creates snapshots, a duplicate is refused
  - award: only eligible, only once, audited and notified
  - reward progress (points to first place)
- Manual: guards, build, landing still renders.

## Implementation notes
- Live standings are computed on request with aggregation (fine at launch scale; cache or precompute if traffic grows). Past months only ever read published snapshots.
- The landing leaderboard (F00 loader) now reads the latest published **college** snapshot (`{rank, name, points}`), so no student names appear on the public page.
- The Region scope is shown as unavailable: colleges have no region field yet. Adding one belongs with F13 (college dashboard).
- Award notifications use category `reward`, which isn't a user-toggle category, so winners always hear about it (subject to the In-app switch).
- Admins may award any **eligible** student in the published snapshot. The review table lists them in rank order with eligibility, and the top eligible one is the expected pick.
- Navigation: Rankings and Rewards are enabled in the student nav, Monthly rewards in the admin nav, and the admin overview "Monthly reward" card links to the current month. The Quiz hub "View rankings" link is live.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 99/99. The new `tests/rankings.test.js` (replica set) covers:
  - IST month boundaries; shared ranks for ties
  - points:
    - quiz ×10; DSA counts only the first acceptance, using the difficulty weight
    - re-acceptance, wrong answers and "run" submissions don't count; other months are ignored
    - students without a college are excluded
  - my-college and India scopes, the "me" row, college totals
  - snapshots: publish once (duplicate → 409), future month → 422, frozen against later activity, audited
  - rewards:
    - award requires a published reward and published standings
    - ineligible students are refused; only one award per month
    - the reward is locked after awarding; the award is audited and the winner notified
  - progress: points to first place
- Production build against the live database ✅:
  - `/rankings`, `/rewards` and `/admin/rewards*` redirect to login when signed out.
  - The admin API returns 401 without a session, 404 for an invalid month, and 403 cross-origin.
  - The landing page still shows the honest "No standings have been published yet". `robots.txt` disallows `/rankings` and `/rewards`.
- **Pending**: the signed-in visual check at 1280 and 375 px, and live multi-student data, which needs SMTP for student accounts.

## Verification results (2026-11-30): dual-theme Rankings & fixed sidebar
- Automated (`npx vitest run --maxWorkers=2`): 22/22 test files passed, 169/169 tests passed in `23.40s` (`tests/rankings.test.js` 7/7 passed). *(Unbounded worker concurrency hit 10s `MongoMemoryServer` startup timeouts on 19 DB suites earlier, so `--maxWorkers=2` was used.)*
- Production build (`npm run build`): compiled cleanly (`81/81` static pages generated).
- Accessibility:
  - `node scripts/a11y-audit.mjs http://localhost:3000`: 0 violations across all 7 public/auth/error routes (`/`, `/explore`, `/login`, `/register`, `/forgot-password`, `/setup/owner`, `/this-page-does-not-exist`).
  - Authenticated Chromium `axe-core` (`wcag2a`, `wcag2aa`) on `/rankings`: `0` violations (27 passed) in Dark theme and `0` violations (27 passed) in Light theme; `How Points Work` modal popup `<dialog>`: `0` violations (14 passed) in both Dark and Light themes (`verify_rankings.py`).
- Signed-in Playwright visual & layout verification (`/login` -> `/rankings` & `/home`):
  - `Console errors: []` and `mobile 375 overflow: False` on both `/rankings` and `/home`.
  - Scrolled sidebar lock check (`1280×680`, scrolled `254px` vertically): sidebar (`aside`) remained fixed (`sideTop: 60`, `sideBottom: 680`, `scrollH: 620 === clientH: 620`, `sideScrollTop: 0`).
  - Visual review confirmed dark/light `/rankings` layout parity (hero banner with non-cartoonish hairline SVG trophy, `Students` / `Colleges` tabs, `Period` / `Scope` dropdowns, real DB platform stats `0 Active Students | 91 Colleges | 3 Ranking Levels`, `College Standings` CTA, and `How Points Work` breakdown).
