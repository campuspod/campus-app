# F29 — TRD: your data

## Code
- **`src/lib/server/privacy.js`**:
  - `EXPORT_SOURCES`, a list of `{ collection, key, omit }` entries.
    - `key` is `userId` everywhere except `posts`, which uses `authorId`.
    - `omit` strips internal fields from the export.
  - `exportData(db, user)` returns `{ exportedAt, account, profile, data: { [collection]: docs } }`.
    - `account` is built from these `user` fields only: name, email, image, collegeId, roles and createdAt.
    - `profile` comes from `profiles` with `_id` equal to the user id.
    - ObjectIds and Dates are serialised.
  - `LEARNING_COLLECTIONS` lists the collections removed by learning-data deletion: `recallAttempts`, `studyPlans`, `dailyPlans`, `studentEligibility`, `applications` and `interviewSessions`.
  - `deleteLearningData(db, userId)` deletes from each of those collections, filtered by `userId`.
  - `requestAccountDeletion` and `cancelAccountDeletion` work on the `deletionRequests` collection.
    - Document shape: `{ userId, status: "pending" | "cancelled" | "completed", requestedAt, cancelledAt? }`.
    - A partial unique index on `{userId}` where `status: "pending"` allows only one pending request per user.
  - `deletionStatus(db, userId)` and `pendingDeletionRequests(db)` (for admins).
  - `isFresh(session, now)` returns true when `session.createdAt` is within the last 15 minutes.
- **`src/app/api/account/data/route.js`**:
  - **GET** returns the export as an attachment with `Cache-Control: no-store`. The checks run in this order: auth, then the fresh-session check (403 `reauth_required`), then a rate limit of 5 per hour. It writes an audit entry.
  - **POST** uses the same-origin, session and fresh-session checks, then zod `privacyActionSchema`. Actions:
    - `delete_learning`, with `confirm: "DELETE"`
    - `request_deletion`
    - `cancel_deletion`

    Each action is audited.
- **UI**: `src/app/(app)/settings/data/page.js` and `components/settings/DataControls.jsx`. "Your data" is added to `AccountMenu`, and the admin page is `src/app/(admin)/admin/(shell)/privacy/page.js`, with an `AdminNav` entry.

## Tests
`tests/privacy.test.js` checks:
- the export contains only this user's documents
- no password, token or other-user data appears in the export
- `posts` are read by `authorId`
- learning deletion removes only this user's documents in the listed collections, and keeps quiz and DSA records
- there is only one pending deletion request, and cancelling it works
- `isFresh`
- schema `confirm` literal

## Verification
### 2026-12-01
- Feature tests: tests/privacy.test.js (4 tests; covers AC-15 export/delete on test data). All passed against a throwaway in-memory MongoDB replica set, with test-only fixtures.
- Full Vitest run: **33 files, 278/278 passed.**
- Isolated verification build (`NEXT_DIST_DIR=.next-f23`): compiled successfully, and the new routes were produced. The owner's `:3000` server was not touched.
- **Not run:** E2E and the signed-in visual check, both on hold per owner instruction (2026-12-01).
