# F13 — TRD

## Files
- `src/lib/shared/regions.js`: the fixed `REGIONS` list.
- `src/lib/server/college-dashboard.js`:
  - `requireFacultyCollege(user)`
  - `collegeOverview(db, collegeId, period)`: ranks, participation, students.
  - `collegeRankTables(db, collegeId, period)`
  - `setCollegeRegion(db, adminId, collegeId, region)`
- `src/lib/server/roles.js`: `setFaculty` / `revokeFaculty` (admin, audited), `listFaculty`.
- `src/lib/server/rankings.js`: `studentStandings` gains `scope: "region"`, and `collegeTotalsFor(period)` uses live data or the snapshot.
- APIs:
  - `POST /api/admin/roles` gains `{action: grant|revoke, role: "faculty", email, collegeId}`.
  - `POST /api/admin/colleges/[id]` `{region}`.
- Pages: `(roles)/college/layout.js`, `(roles)/college/page.js`, `(roles)/college/rankings/page.js`.

## Data
- `user`: `roles[]` gains `faculty`, plus `facultyCollegeId` (string).
- `colleges`: gains `region` (one of `REGIONS`) and `regionUpdatedAt`.

## Participation queries (period range)
| Activity | Query |
|---|---|
| Quizzes | `quizAttempts.distinct("userId", {status: submitted, submittedAt in range, userId in collegeStudentIds})` |
| DSA | `dsaSubmissions.distinct("userId", {createdAt in range, userId in collegeStudentIds})` |
| Hackathons | approved registrations of hackathons whose `[startsAt, endsAt]` overlaps the range → `memberIds ∩ collegeStudentIds` |

- Registered students: `user.countDocuments({collegeId})`.

## Checks
- Vitest:
  - faculty grant requires an existing account and an approved college; revoke removes the role and the college
  - region validation
  - overview: ranks (region / India), participation unique counts in period, students table scoped to the college
  - student rankings region scope
- Manual: guards, build.

## Implementation notes
- `facultyCollegeId` is declared as a Better Auth additional field with `input: false`, so it's on the session user and can't be set by sign-up input. Only the admin `setFaculty` writes it.
- `/admin/roles` is now "Organizers & faculty", with a faculty section (email + approved college). On `/admin/colleges` → Approved, each college has a region selector (fixed `REGIONS` list, audited).
- The student account menu shows "College dashboard" for faculty. Faculty pages use the shared `AdminShell` with a "Faculty (College)" badge and a "Student view" link.
- The Rankings **Region** scope is live. It ranks students of colleges in the viewer's college region. Without a region it falls back to India, with a note. Past months filter the published India snapshot by the region's current colleges.
- The participation bars are scaled to registered students. Their width is the only inline style (data-driven).

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 103/103. The new `tests/college.test.js` covers:
  - faculty: unknown email → 404, an unapproved college → 400; the grant sets the role and college and lists the college name; revoke removes both; both are audited
  - a region outside the list → 400; setting a listed region works
  - overview:
    - registered count, unique participation (a repeat quiz counts once, other months are excluded, DSA counts any submission)
    - hackathon members only for this college's students
    - India rank 3 of 3 and regional rank 2 of 2
    - only this college's students appear in the performance table
  - college rank tables (India and region)
  - the student Rankings Region scope
- Production build against the live database ✅:
  - `/college`, `/college/rankings` and `/rankings?scope=region` redirect to login when signed out.
  - The region and faculty APIs return 401 without a session, 400 for an unknown region, and 403 cross-origin.
  - `get-session` still works with the new additional field.
- **Pending**: the signed-in visual check at 1280 and 375 px, and live data, which needs student accounts and therefore SMTP.
