# F09 — TRD

## Files
- `src/lib/server/notifications.js`:
  - `notify(db, {userId, category, type, actorId, subject, text, link, dedupeKey})`
  - `notifyMany`, `listNotifications`, `unreadCount`, `markRead`, `markAllRead`
  - `getPrefs`, `savePrefs`
- Hooks added inside existing server libs, after each write succeeds:
  - `connections.js` (request, accept)
  - `teams.js` (request, decide, remove)
  - `hackathons.js` (decideRegistration, publishResults, assignJudge)
  - `events.js` (cancelEvent)
  - `posts.js` (addComment, toggleLike)
- API: `POST /api/notifications` `{action: read|readAll|prefs, id?, prefs?}`.
- Pages and routes:
  - `(app)/notifications/page.js`
  - `(app)/notifications/open/[id]/route.js`: GET marks the item read for this user, then redirects to its stored internal link.
- The member layout passes `unread` to `AppShell`, and the bell becomes a link.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `notifications` | `{userId, category, type, actorId?, subject, text, link, refId?, dedupeKey?, readAt, createdAt}` | `{userId, createdAt:-1}`, `{userId, readAt}`, `{userId, dedupeKey}` unique partial, TTL `createdAt` 180 days |
| `notificationPrefs` | `{_id:userId, team, hackathon, event, social, quiz, inApp, email, updatedAt}` | `_id` |

- Defaults: every category on, `inApp` on, `email` off.

## Checks
- Vitest:
  - prefs respected; no self-notification
  - dedupe (likes)
  - list / unread / markRead ownership (another user's id has no effect)
  - markAllRead
  - integration: connection request → recipient notified; accept → requester notified
  - team decision; results published → members notified
- Manual: guards, build.

## Implementation notes
- `notify()` lives inside the existing server libs, after each successful write (see the PRD trigger table). It never throws, skips self-notifications and non-internal links, and checks preferences on every call.
- Likes are de-duplicated per liker and post (`dedupeKey`), so like → unlike → like sends one notification.
- The shell bell is a link with an unread badge. The member layout computes the count, which refreshes on navigation or `router.refresh()`.
- `/notifications/open/[id]` (GET) marks the item read only when `userId` matches the session, then redirects to the stored internal link (it falls back to `/notifications`).
- The Email channel stays off and disabled while SMTP isn't configured. The server forces `email: false` in that case. Email sending itself is deferred until SMTP exists.
- "Change password" uses the existing email-code reset flow. "Profile visibility" is shown as Later.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 76/76. The new `tests/notifications.test.js` (replica set) covers:
  - no self-notifications; external and `//` links refused
  - the category preference and the `inApp` switch are respected
  - email can't be enabled without SMTP
  - read state is owner-scoped: another user's mark-read has no effect; unread filter and mark-all
  - hooks: connection request → recipient, accept → requester (with name snapshots)
  - like de-duplication; liking your own post sends nothing
  - team join request → lead, decision → requester
  - all 70 earlier tests still pass with the hooks in place
- Production build against the live database ✅:
  - `/notifications` and `/notifications/open/[id]` redirect to login when signed out.
  - The API returns 401 without a session, 400 for bad preferences, and 403 cross-origin.
- **Pending**: the signed-in visual check at 1280 and 375 px, and multi-account delivery, which needs SMTP for student accounts.
