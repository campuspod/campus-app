# F29 — Your data: export, learning-data deletion, account deletion request

Source: MVP Kit v1.1:
- `docs/06` (Student privacy)
- the `docs/09` security matrix row "Privacy export/delete"
- backlog item **CP-017** (privacy part)
- acceptance row **AC-15**

## Problem
The kit requires the following:
- Students can access, export and delete their data.
- Withdrawing consent stops optional processing.
- Required retention is kept separate from approved deletion.

Campus Pod had no export and no deletion path.

## What the student gets (`/settings/data`, "Your data" in the account menu)
1. **Download my data.** This gives a JSON file of everything Campus Pod stores that belongs to the student:
   - account basics and profile
   - posts they wrote
   - quiz attempts, DSA submissions, drafts and attempts
   - learning progress, analyses, sprints, résumés and evidence
   - revision answers
   - study plan and plans
   - eligibility details and applications
   - interview sessions
   - event registrations and team requests
   - notifications

   Internal secrets are never included: password hashes, session tokens and other students' data. Messages are not in this version, because each one also belongs to the other person.
2. **Delete my learning and placement data.** This immediately removes:
   - revision answers
   - study plan and plans
   - eligibility details
   - application tracking
   - interview sessions

   This is the data created by the MVP Kit sections. It **can't be undone**. The student confirms by typing `DELETE`. Quiz and DSA records stay, because rankings and rewards depend on them; they go with account deletion.
3. **Request account deletion.** This records a request that the Campus Pod team reviews and completes. The student can cancel it while it's pending.
   - The page states plainly that it isn't instant. Some records may have to be kept for a limited time where the law requires it, and backups expire on their own schedule.
   - Admins see the pending requests at `/admin/privacy`.

## Security
- Every action works only on the signed-in user's own data.
- Export and deletion need a **recent sign-in** (within the last 15 minutes). If the sign-in is older, the page explains how to sign in again. Kit: "Reauthenticated owner".
- Every action is written to the audit log: `account.export`, `account.delete_learning_data`, `account.deletion_requested` and `account.deletion_cancelled`.
- The export is sent with `no-store` and as an attachment. Nothing is cached or kept on the server.

## Out of scope
- automated full account erasure across teams, hackathons and messages (an admin completes it manually for now)
- processor (third-party) deletion propagation
- message export
