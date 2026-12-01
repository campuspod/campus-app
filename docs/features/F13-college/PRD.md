# F13 College dashboard (faculty) — PRD

Reference: S20 College dashboard, with the "Faculty (college)" badge, the period picker, Regional rank / India rank, Participation, and Student performance. The college, ranks and counts in the screenshot are layout only, and the reference's "Sample data" tag isn't used because everything shown is real.

## Roles
- **Faculty**: assigned by a platform admin to **exactly one college**, using an existing account's email (`/admin/roles`).
  - Faculty see only that college's data.
  - The assignment is audited and can be revoked.
- **Regions**: admins set each approved college's region from a fixed list (`/admin/colleges` → Approved). This also enables the **Region** scope on student Rankings.

## Scope
1. **College dashboard** (`/college`), in the faculty shell, with a period picker (this month live, plus published months):
   - **Regional rank**: "N of M participating colleges", with the region tag. If no region is set, it says so.
   - **India rank**: "N of M participating colleges". A participating college is one with at least one ranked student in the period.
   - **Participation**: unique students per activity in the period: Quizzes (submitted attempts), DSA practice (any run or submit), Hackathons (members of approved registrations whose hackathon runs during the period). Each shown as a bar against the college's registered students.
   - **Student performance**: the college's ranked students for the period, with Quiz points, DSA points and Total. Student names link to their profiles.
2. **College rankings** (`/college/rankings`): the region and India college tables for the period, with this college highlighted.
3. **Rankings Region scope** (student Rankings page): students whose college is in the viewer's region.

## Rules
- Every faculty read checks `roles: faculty` and `facultyCollegeId` on the server. There's no college switcher.
- Past months read published snapshots only. The current month is live and marked provisional.
- No personal data beyond names and points. Emails and mobile numbers are never shown.

## Acceptance criteria
- AC1: Non-faculty → 404. A faculty member can't see another college (tested at the library level).
- AC2: Participation counts are unique students, in the period only (tested).
- AC3: Regional and India ranks are computed from college totals, with shared ranks for ties (tested).
- AC4: Region assignment is admin-only, validated against the fixed list, and audited.
- AC5: Without a database: unavailable states. Empty states where nothing has happened yet.
- AC6: Matches S20 at 1280 px, works at 375 px, and is `noindex`.
