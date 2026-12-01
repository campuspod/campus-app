# F30 — TRD: user invites

## Data
`userInvites` stores one document per invite:

```
{ _id: <sha256 of token>, email, name, role: "student", createdAt, expiresAt, usedAt }
```

A TTL index on `expiresAt` removes invites once they expire.

## Code
- **`scripts/invite-user.mjs`** (`npm run user:invite -- --email … --name "…"`)
  - Validates the email and name.
  - Refuses if a `user` with that email already exists.
  - Creates a 32-byte random token and stores only its hash.
  - Prints `${APP_URL}/setup/invite#<token>`.
- **`src/app/api/setup/invite/route.js`** uses `postRoute(inviteSetupSchema)`. It accepts two actions:
  - `peek {token}` returns `{email, name}` for a valid invite that hasn't been used. Otherwise it returns 410.
  - `complete {token, password}`:
    1. Atomically claims the invite with `usedAt`.
    2. Refuses if the email now exists, and releases the claim.
    3. Calls `signUpEmail` with the invite's name and email.
    4. Sets `emailVerified: true` and `roles: ["student"]`.
    5. Sets the session cookies.

    If account creation fails, the claim is released so the link can be retried.
  - Rate limit: 10 per 15 minutes per IP.
- **`src/app/setup/invite/page.js`** and **`components/auth/InviteSetupForm.jsx`**: the page is `noindex` with `referrer: no-referrer`. The token is read from the URL fragment, then removed from the address bar.

## Tests
`tests/invites.test.js` checks that:
- peeking works only for valid invites
- an expired or used invite returns 410
- the claim is atomic, so a second use fails
- an existing email is refused
- the schema rejects bad tokens and weak passwords

## Verification
### 2026-12-01
- `tests/invites.test.js`: 4/4 passed on an in-memory replica set with `example.test` fixtures.
- Production build passed. `:3000` was restarted on it. In the browser pane, `/setup/invite` with an invalid token shows "This invite link is invalid, expired or already used", and the token is removed from the address bar.
- PowerShell's npm shim drops `--flag` words, so the script also accepts `npm run user:invite <email> "<Full Name>"`.
- Live invites were created on the owner's instruction, run in the owner's own terminal so the links never entered chat:
  - Shyam Mohan
  - Arpit Prajapati

  The third founder's address (`161@gmail.com`) was refused because it can't be a Gmail address, which needs at least 6 characters.
- The owner then sent the full addresses. The unused invite for the wrong `works7@gmail.com` was removed; no account had been created from it. New invites were issued:
  - Rishi Shrivastava
  - Arpit Prajapati, using the correct address

  All three founder invites are now pending, and each expires 24 hours after it was issued.
