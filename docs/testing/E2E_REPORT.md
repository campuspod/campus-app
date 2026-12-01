# Test report (2026-12-01)

**Excel workbook:** [`Campus-Pod-Test-Report.xlsx`](Campus-Pod-Test-Report.xlsx). It's generated from the real result files by `npm run test:report`.

| Sheet | Contents |
|---|---|
| Summary | Counts by layer, browser and area, as formulas |
| Test Cases | One row per executed test, 638 in total |
| Bugs | Defects found in this pass |
| Test Corrections | Places where the test was wrong, not the app |
| Blocked & Not Covered | What couldn't be tested, and why |
| Environment | Where and how the run happened |

## Final run (all numbers from executed tests)

| Layer | Executed | Passed | Failed |
|---|---|---|---|
| Unit/integration, Vitest (26 files) | 207 | 207 | 0 |
| E2E Chromium (every suite + setup) | 291 | 289 | 2 |
| E2E Firefox (@smoke) | 35 | 35 | 0 |
| E2E Mobile Chrome, Pixel 7 emulated (@smoke) | 35 | 35 | 0 |
| E2E WebKit / Safari engine, over the local HTTPS proxy (@smoke) | 35 | 35 | 0 |
| E2E Mobile Safari, iPhone 14 emulated, HTTPS (@smoke) | 35 | 35 | 0 |
| **Total** | **638** | **636** | **2** |

Nothing was skipped. Each browser ran against its own fresh isolated database. Mobile results are emulation, not physical devices.

## Bugs
12 found, 11 fixed, 1 open:

| Bug | Severity | Fix |
|---|---|---|
| UI-01 | Medium | Landing header overflowed at 320 px |
| UI-02 | Medium | Public footer overflowed at 320 px |
| UI-03 | Medium | `/teams` page overflowed at 320 px |
| A11Y-01 | Medium | Account-menu accessible name didn't match its visible text |
| A11Y-02 | Low | Team faces: aria-label on a plain div |
| A11Y-03 | Medium | Dark avatar contrast on light pages |
| A11Y-04 | Low | Landing and login accent contrast |
| A11Y-05 | Low | Register kicker and label contrast |
| RANK-01 | High | The running month's standings could be frozen, which then blocked the real month-end publish |
| API-01 | Low | DSA 503 didn't name the judge service |
| SEC-09 | Medium | Guard order on admin and member APIs (fixed earlier the same day) |

**Open: BUG-E2E-A11Y-06.** White text on the brand orange `#fd7300` (landing "Get Started" / "Practice" CTAs and the active carousel dot) has 2.75:1 contrast, and WCAG needs 4.5:1. This is the only cause of the 2 failing tests (axe on `/`, light and dark). It needs an owner decision:
- (a) dark text `#1c1917` on the same orange, 6.35:1; or
- (b) a darker orange behind the white text.

## Not testable here
- **Email-code registration and password reset:** needs SMTP.
- **Image upload:** Cloudinary is off in E2E. The live round trip was verified separately in F18.
- **Ranked DSA verdicts:** needs the judge.
- **Not built in the app:** student ID verification, recruiter flows, reward claims, suspension and account deletion.
- **Not yet run:**
  - visual-regression baselines (they need owner review)
  - Lighthouse
- **Physical devices:** not available.

## Re-run
```powershell
npm run e2e:build
npx vitest run --no-file-parallelism --reporter=default --reporter=json --outputFile.json=test-reports/vitest-results.json
npm run e2e:all
npm run test:report
```
