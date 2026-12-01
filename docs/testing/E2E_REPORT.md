# Test report (2026-12-01, after the emerald colour change and MVP Kit F23–F30)

**Excel workbook:** [`Campus-Pod-Test-Report.xlsx`](Campus-Pod-Test-Report.xlsx). It is generated from the real result files by `npm run test:report`.

| Sheet | What's in it |
|---|---|
| Summary | Counts by layer, browser and area (formulas) |
| Test Cases | 817 rows |
| Bugs | Bugs found and their status |
| Test Corrections | Places where the test was wrong, not the app |
| Blocked & Not Covered | What couldn't be tested |
| Environment | Where and how the run happened |
| **Theme Audit** | One row per page: does dark work, does light work, is there a theme switch, which light blocks remain |

## Final run

| Layer | Executed | Passed | Failed |
|---|---|---|---|
| Unit/integration (Vitest, 34 files) | 282 | 282 | 0 |
| Chromium: every suite, including the new MVP Kit flows and the 55-page theme audit | 375 | 344 | 31 |
| Firefox (@smoke) | 47 | 47 | 0 |
| Mobile Chrome (@smoke) | 47 | 47 | 0 |
| WebKit / Safari engine, HTTPS (@smoke) | 47 | 47 | 0 |
| Mobile Safari, HTTPS (@smoke) | 47 | 47 | 0 |
| **Total** | **817** | **786** | **31** |

**All functional, security and accessibility tests pass.** The 31 failures are all theme-audit findings: pages that have no dark theme at all.

## Bugs fixed today
- **Composer language dropdown (owner report):** white field and white option list in dark theme.
- **Every dropdown (owner report):** the native arrow sat flush against the edge. It's now one inset chevron that follows the theme.
- **Email-code boxes on `/register` and `/forgot-password`:** they stayed white in dark theme. This was the same global `:read-only` rule, which now uses `:where()`.
- **`/register` heading accent contrast:** 2.99:1, now 4.6:1.
- **"Eligible" badge contrast:** 4.28:1 in light and 3.09:1 in dark. Both now pass.
- **`/settings/data`:** the light/dark switch was missing.

## Where dark theme is missing (open)
- **Student pages:**
  - `/connections`
  - `/notifications`
  - `/profile/setup`
  - `/teams/new`
  - `/learning/sprint/deliverable`
  - Detail pages weren't audited.
- **Role dashboards:** all `/admin/*` pages, `/college/*`, `/organizer/*` and `/judge`.
- **Public:** `/explore`, which has its own fixed light design.

## Not testable here
- **Email codes:** needs SMTP.
- **Cloudinary upload:** turned off during E2E.
- **Judge verdicts:** needs the judge.
- **AI hints and feedback:** no AI provider is configured.
- **Not built:**
  - ID verification
  - recruiter accounts
  - automatic full account erasure
- **Not run:**
  - visual baselines (they need owner review)
  - Lighthouse
- **Physical devices:** not available.

## Re-run
```powershell
npm run e2e:build
npm run e2e:all
npm run test:report
```
