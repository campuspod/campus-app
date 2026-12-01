# F28 — Placement office (PodPlacement): drives import, cohort funnel and verification

Source: MVP Kit v1.1. This covers:
- module **PodPlacement**
- screen **U11**
- backlog item **CP-016** (college dashboard and CSV)
- the verification half of **CP-015**
- acceptance rows **AC-12** (college isolation) and **AC-17** (verified outcomes distinguish self-reports; unauthorized verification denied)

## Who
The kit's "TPO" (training and placement officer) is Campus Pod's existing **faculty** role. An admin assigns it to exactly one approved college (F13).

Every read and write is limited to that one college. There's no college switcher, and other colleges are invisible.

## What the faculty member gets (`/college/placement`, a new "Placement" entry in the college nav)
1. **Import drives from CSV, with a preview before anything is saved.**
   - The faculty member pastes or uploads a CSV with these columns:
     - `external_id`, `title`, `organization`, `type`, `work_mode`, `location`
     - `apply_link`, `source_link`, `apply_by`, `description`
     - optional `compensation`, `eligibility_text`, `min_cgpa`, `batches`, `branches`, `max_backlogs`
   - **Preview (dry run)** checks every row against the same rules admins use for opportunities. It shows each row's errors, and flags duplicate `external_id`s, whether repeated within the file or already imported for this college.
   - **Import** works only when every row is valid. It's all-or-nothing, in one transaction, and recorded in the audit log.
   - Imported drives are published **for this college only**. Each one keeps its official source link, which students see.
   - Limits: 200 rows and 200 KB per import. `apply_by` is a date in India time (`2026-12-20`, meaning 23:59 IST) or a date and time (`2026-12-20 17:00` IST).
2. **Cohort funnel.**
   - It shows how many of the college's students tracked an application at each stage: Interested, Applied, Online test, Interview, Offer, Accepted, Rejected, Withdrawn. Each stage also shows how many are verified.
   - The denominator is the number of registered students.
   - **Small-cell suppression:** any count from 1 to 9 is shown as "<10". If only one cell in a row is suppressed, a second cell is suppressed too, so the hidden value can't be worked out from the total.
   - Individual students are never ranked or listed here.
3. **Upcoming deadlines.** Drives visible to this college that close in the next 14 days, with how many of the college's students track each one (suppressed below 10).
4. **Verification requests.** A student can ask their own college's placement office to verify an application stage (Applied or later). Only those requests appear here, showing the student's name, the posting and the stage.
   - The faculty member **verifies** or **declines** each one with a short evidence note, for example "Offer letter seen 12 Dec".
   - The verifier and the date are recorded.
   - "Offer" and "Accepted" stay distinct.

## What the student gets
On a tracked application at the Applied stage or later, a **"Ask my placement office to verify"** button appears. The student must belong to an approved college.
- The status reads "Verification requested", "Verified by placement office" or "Not verified" (with the note).
- If the student changes the stage, the request is cleared and the status goes back to self-reported.

## Rules
- Students can never set "verified". Only faculty of that student's own college can, and only for a requested verification.
- Faculty never see raw quiz answers, code, chats, private mistake history or self-assessments.
- The CSV is treated as untrusted data. Any formula-like text is stored as plain text and never evaluated.

## Out of scope
- intervention export
- outcome CSV import
- the readiness-band aggregates (they need a persisted mastery projection)
- MFA for faculty (it depends on the auth provider setup)
