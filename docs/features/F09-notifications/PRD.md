# F09 Notifications & settings — PRD

Reference: S13 Notifications & settings. Names, times and counts are layout only.

## Scope
1. **In-app notifications** (`/notifications`):
   - All / Unread filters with counts, and **Mark all as read**.
   - Each item has an icon or avatar, a sentence, its category, a relative time, an Unread tag, and a primary action (View team, View scores, …).
   - Connection requests show inline **Accept / Decline** while they're still pending.
   - Opening an item marks it read.
2. **Shell bell:** links to `/notifications` and shows an unread dot and count.
3. **What creates a notification** (never for your own actions):
   | Category | Trigger → recipient |
   |---|---|
   | Team requests | connection request → recipient; connection accepted → requester; team join request → lead; join accepted/declined → requester; removed from team → member |
   | Hackathons | registration approved/rejected → team members; round results published → members of approved teams; assigned as judge → judge |
   | Event updates | event cancelled → registered attendees |
   | Posts | comment on your post → author; like on your post → author (one per liker per post) |
   | Quiz reminders | reserved for F10 (toggle stored now) |
4. **Preferences:**
   - Toggles: Team requests, Hackathons, Event updates, Posts, Quiz reminders.
   - Delivery channels: **In app** (on by default) and **Email**. Email is off and disabled until SMTP is configured, and the page says so.
   - Saving takes effect immediately for new notifications.
5. **Account settings:**
   - Edit profile → `/profile/setup`.
   - Change password → the existing email-code reset flow (`/forgot-password`).
   - Profile visibility is shown as "Later".

## Rules
- You can only read or modify your own notifications. Every mutation filters by `userId`.
- Notification text is built server-side from IDs plus a name snapshot. The link is always an internal path.
- Notifying never breaks the action that triggered it: errors are swallowed and logged without personal data.
- Retention: notifications expire after 180 days (TTL).

## Acceptance criteria
- AC1: Session required. Ownership is enforced on read, mark-read and prefs.
- AC2: Without a database: unavailable states and 503. The bell hides its count.
- AC3: Preferences are respected (off → nothing is created). There are no self-notifications. Likes are de-duplicated.
- AC4: Empty states: "You're all caught up". No fake notifications.
- AC5: Matches S13 at 1280 px, works at 375 px, and is `noindex`.
