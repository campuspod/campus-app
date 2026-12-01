# F26 — TRD: eligibility and applications

## Data
- **`opportunities`** (F20) gains four optional fields. Existing documents without them evaluate as "No structured criteria".
  - `minCgpa`: number or null
  - `batches`: array of int
  - `branches`: array of branch keys
  - `maxBacklogs`: int or null
- **`studentEligibility`** holds one document per user. Unique index `{userId}`.
  - Fields: `{ userId, cgpa, batch, branch, backlogs, updatedAt }`. Each value may be null.
- **`applications`** holds one document per user and opportunity. Unique index `{userId, opportunityId}`; second index `{userId, updatedAt: -1}`.
  - Fields: `{ userId, opportunityId, stage, history: [{ from, to, reason, at, by: "student" }], verification: { status: "self_reported" }, createdAt, updatedAt }`
  - The history array is append-only. It only grows through `$push`.

## Code
- **`src/lib/shared/opportunity-options.js`** adds `BRANCHES`, `APPLICATION_STAGES` and `NEXT_STAGE`.
- **`src/lib/shared/eligibility.js`** holds pure functions:
  - `evaluateEligibility(rules, details)` returns `{ status: "eligible"|"ineligible"|"unknown"|"none", checks: [{ rule, label, ok: true|false|null, detail }] }`. Any `false` makes the result ineligible. Otherwise any `null` makes it unknown. Otherwise the result is eligible.
  - `parseList`
  - `stageChangeNeedsReason(from, to)`
- **`schemas.js`**:
  - The opportunity values gain `minCgpa`, `batches`, `branches` and `maxBacklogs`. The form sends strings, and zod transforms them, checking that each branch is in the allowlist.
  - New `opportunityStudentSchema`, a discriminated union of `details` and `track`.
- **`src/lib/server/applications.js`**:
  - `getDetails` and `saveDetails`.
  - `trackApplication(db, user, {opportunityId, stage, reason})`. It checks visibility with `getOpportunity`, then:
    - requires a reason when needed
    - returns 409 on a no-op
    - upserts the document, pushes a history entry, and resets verification to `self_reported`
  - `myApplications(db, userId)`.
- **`src/lib/server/opportunities.js`**:
  - `view()` exposes the rules.
  - It takes no `userId`, so nothing personal is in the view.
- **`src/app/api/opportunities/route.js`**: POST through `memberPost`, rate limited to 120 per hour per user. The F21 `opportunities` flag now also covers `/api/opportunities`.
- **UI**:
  - `ItemForm` gets the four optional fields; list values are comma-separated.
  - New client components: `EligibilityForm.jsx` and `ApplicationTracker.jsx`.
  - The `/opportunities` list shows an eligibility badge per card, plus the "My applications" and "Your eligibility details" sections.
  - The detail page shows the eligibility checks, the mentioned skills with F23 status, and the tracker.

## Tests
`tests/applications.test.js` covers:
- AC-16: missing values stay unknown, and a known failure means ineligible
- every rule type, and the "none" result
- schema transforms and the branch allowlist
- stage transitions, the reason rule and history
- an invisible opportunity returns 404
- the student can't set verified, and there's no field for it
- each student sees only their own applications

## Verification
### 2026-12-01
- Feature tests: tests/applications.test.js (11 tests; covers AC-16 unknown stays unknown). All passed against a throwaway in-memory MongoDB replica set, with test-only fixtures.
- Full Vitest run: **33 files, 278/278 passed.**
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the new routes were produced. The owner's `:3000` server was not touched.
- **Not run:** E2E and the signed-in visual check, both on hold per owner instruction (2026-12-01).
