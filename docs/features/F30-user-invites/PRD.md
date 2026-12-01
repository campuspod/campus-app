# F30 — Founder and student invites (one-time setup link)

## Problem
The owner needs accounts for the three co-founders now. The founders will be made admins later.

Normal sign-up needs an emailed code, and SMTP isn't configured yet. Making accounts directly in the database would mean someone other than the founder picks their password, and nobody would confirm the email belongs to them.

## Solution
An operator command, modelled on `owner:setup`:

```
npm run user:invite -- --email founder@example.com --name "Full Name"
```

It prints a **one-time link** that is valid for 24 hours. The owner sends the link privately to that person.

- The person opens the link. They see the name and email it was made for. They set **their own password**, which needs at least 10 characters.
- A **student** account is created. Owning the link counts as email verification, the same way it does for owner setup.
- The person is signed in and sent to profile setup. Their college can be chosen there later.
- Admin rights are not granted by this flow. The owner grants them afterwards from `/admin/roles`.
- If an account with that email already exists, the command refuses. A link that is used, expired or wrong shows a clear message.

## Rules
- The password is never seen by the operator or by Claude.
- The token is stored only as a SHA-256 hash, and the link carries it in the URL fragment, so it never reaches server logs.
- No other data is created: no posts and no activity.
