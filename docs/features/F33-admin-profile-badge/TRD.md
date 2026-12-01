# F33 — TRD: admin profile and badge

## Data
`profiles` (keyed by user id) gains an optional `kind: "staff"` and `title` (the designation). Admins reuse:
- `name`
- `about` (≤ 400)
- `linkedin`
- `completedAt`

No other student fields are written for admins.

## Code
- **`src/lib/server/profiles.js`**
  - `getStaffProfile(db, user)` returns `{ name, title, about, linkedin }`.
  - `saveStaffProfile(db, userId, values)` sets `kind: "staff"`, updates `user.name`, and sets `completedAt` on the first save.
  - `publicView` adds `admin: boolean` and `title`. `getMemberProfile` reads `roles`.
- **`src/lib/server/posts.js`** — `authorsById` reads `roles` from `user` and `title` from `profiles`. Each author gets `admin` and `title`.
- **`src/lib/server/schemas.js`** — new `staffProfileSchema`: name, title, about and linkedin, using the existing link rules.
- **API** — `src/app/api/admin/profile/route.js` (`adminPost`): same-origin check, then admin role, then schema, then an audit entry (`admin.profile`).
- **UI**
  - Pages:
    - `src/app/(admin)/admin/(shell)/profile/page.js`
    - `components/admin/StaffProfileForm.jsx`, which reuses the exported `PhotoControl`
  - Navigation:
    - `AdminNav`: a "My profile" entry
    - `AccountMenu`: "Edit profile" goes to `/admin/profile` for admins
  - Redirect: `/profile/setup` redirects admins to `/admin/profile`.
  - Public profile: `/profile/[id]` uses a staff layout when `profile.admin` is true.
  - Feed: `PostCard` shows an Admin badge for posts and comments, and the designation in the meta line. `feed.module.scss` gets `.adminBadge`.

## Tests
`tests/admin-profile.test.js` checks:
- the staff profile saves only staff fields
- the user's name is updated
- `publicView` exposes `admin` and `title` only for admins
- `authorsById` marks admins
- the schema rejects student fields

## Verification
### 2026-12-01
- `tests/admin-profile.test.js` covers:
  - the schema allows only staff fields
  - a staff save writes no student fields and renames the account
  - `getMemberProfile` exposes `admin` and `title` only for admins
  - post and comment authors carry the server-side admin role and designation
- These ran together with `tests/profiles.test.js` and `tests/posts.test.js`: 19/19 passed.
- The production build passed, and `:3000` was restarted on it.
  - `/admin/profile` asks for sign-in when signed out.
  - `POST /api/admin/profile` returns 401 when signed out.
- **Not run:** a signed-in visual check of the admin console page and the badge.
