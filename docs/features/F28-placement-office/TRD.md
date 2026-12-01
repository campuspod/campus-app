# F28 — TRD: placement office

## Data
- **`opportunities`** — imported rows add these fields:
  - `source: "college_csv"`
  - `externalId`
  - `importId`
  - `audience: <collegeId>`
  - `status: "published"`
  - `version: 1`
  - `createdBy: <faculty id>`

  There's a partial unique index on `{audience, externalId}`, applied where `externalId` is a string.
- **`applications`** (F26) — `verification` becomes:
  ```
  { status: "self_reported" | "requested" | "verified" | "declined", requestedAt?, by?, at?, note? }
  ```
- **`auditLog`** gets these entries:
  - `college.drives_import`: `{ count, importId }`
  - `application.verify`
  - `application.decline`

## Code
- **`src/lib/shared/csv.js`**
  - `parseCsv(text)` is an RFC 4180 subset: quotes, escaped quotes, CRLF, and a BOM.
  - It never evaluates cell contents.
- **`src/lib/shared/suppression.js`**
  - `suppress(cells, min = 10)` applies primary suppression (values 1–9 become `"<10"`).
  - It then applies complementary suppression: when exactly one cell is hidden, the smallest other non-zero cell is hidden too.
- **`src/lib/server/placement.js`**. Every export takes the faculty member's own `collegeId`.
  - `previewDrives(db, collegeId, csv, now)` returns `{ rows: [{ line, values?, errors[], duplicate }], ok, count }`.
    - Rows are mapped, then validated with `itemValueSchemas.opportunities`.
    - The audience is forced to the faculty member's college.
  - `importDrives(client, db, faculty, csv, now)` re-runs the preview. If any row fails it returns 400. Otherwise it inserts all rows inside `withTransaction` and writes the audit entry.
  - `cohortFunnel(db, collegeId)` aggregates `applications` joined to the college's students, with suppression.
  - `upcomingDeadlines(db, collegeId, now)`.
  - `verificationQueue(db, collegeId)`.
  - `decideVerification(db, faculty, collegeId, { applicationId, decision, note })`. The application's student must belong to `collegeId` and the status must be `requested`; otherwise it returns 404 or 409.
- **`src/lib/server/applications.js`**
  - `requestVerification(db, user, opportunityId)`: requires a `collegeId` and a stage at Applied or later.
  - `appView` exposes `verification: { status, note }`.
- **APIs**
  - `src/app/api/college/placement/route.js`: same-origin check, then session, then faculty check (403 for anyone else), then zod, then the handler. Actions: `preview`, `import`, `decide`. Rate limit: 60 per hour.
  - `/api/opportunities` gains the action `request_verification`.
- **UI**
  - `src/app/(roles)/college/placement/page.js` with `components/college/DrivesImport.jsx` and `VerificationQueue.jsx`.
  - The college `NAV` gets a "Placement" entry.
  - `ApplicationTracker` shows the request button and the status.

## Tests
`tests/placement.test.js` covers:
- the CSV parser
- suppression, primary and complementary
- preview errors and duplicates, within the file and against existing imports
- all-or-nothing import scoped to the college
- funnel suppression
- deadlines scoped to the college
- verification:
  - a student can't verify
  - faculty of another college get 404
  - an unrequested application gets 409
  - verify records the verifier, date and note
  - a later student change resets the verification
- the guard: a non-faculty user is refused

## Verification
### 2026-12-01
- Feature tests: tests/placement.test.js (8 tests; covers AC-12 college scoping, AC-17 unauthorized verification denied). All passed against a throwaway in-memory MongoDB replica set, with test-only fixtures.
- Full Vitest run: **33 files, 278/278 passed.**
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the new routes were produced. The owner's `:3000` server was not touched.
- **Not run:** E2E and the signed-in visual check, both on hold per owner instruction (2026-12-01).
