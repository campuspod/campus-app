# F16 Messages — TRD

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `messages` | `{thread, kind: direct\|team, users?: [a,b] (direct), teamId? (team), senderId, text, createdAt}` | `{thread:1, _id:-1}`, `{users:1, _id:-1}` |
| `messageRequests` | `{_id: pairKey, users:[a,b], sender, recipient, text, status: pending\|accepted\|rejected, createdAt, decidedAt?}` | `_id` (unique per pair) |
| `messageReads` | `{_id: "<userId>\|<thread>", userId, thread, lastId, at}` | `{userId:1}` |

### Thread keys
- **Direct:** `direct:<pairKey(a,b)>`, where `pairKey` comes from F04 and sorts the two IDs. The key is derived, so there's no thread document to create, and two concurrent "start" actions can't make two threads.
- **Team:** `team:<teamId>`.

### Message requests
- Requests use `_id = pairKey`. Creating one is a single upsert with `$setOnInsert` on that `_id`, so concurrent requests produce one document and the losers get a 409.
- The introductory text lives on the request document, so creating the request and storing its message is one atomic write. The history shows it as the first message.

## Access (`src/lib/server/messages.js`)
`resolveThread(db, me, kind, id)` runs on every read and write.

### Direct (`id` is the other member)
- Rejected if `id === me`, if `id` isn't a valid ObjectId, or if the user doesn't exist → 404.
- `open = connected (connections.status = accepted, read now) || request.status === "accepted"`.
- State, worked out in this order:
  1. `open`
  2. `pending_out`
  3. `pending_in`
  4. `rejected`
  5. `can_request` (no request yet)
- What each state allows:
  - **Sending:** `open` allows a message, and `can_request` creates a request. Every other state → 409.
  - **History:** you can always read the history of your own pair. Every key includes `me`, so it can't reach anyone else's conversation.

### Team (`id` is the team)
- Access requires `teams.findOne({_id, memberIds: me})`; otherwise 404, the same as a missing team, so a team's existence isn't revealed.
- Membership is read on every request, so joining (`decideRequest` → `$addToSet memberIds`), leaving and removal take effect immediately.

### Accept / reject
- `updateOne({_id: pair, recipient: me, status: "pending"})`; only the recipient can match, and a second decision gets 409.
- Accepting notifies the sender.

## API (`src/app/api/messages/route.js`)
### `GET /api/messages`
- Returns the inbox: `{direct[], requests[], teams[], requestCount}`.
- With `?kind=direct|team&id=<24 hex>` it returns `{thread, messages}` and updates the caller's read marker.
- Steps: services 503 → session 401 → zod query → access check.
- Every response is `Cache-Control: private, no-store`.

### `POST /api/messages`
- Body, a zod discriminated union:
  - `{action:"send", kind, id, text: 1–2000 chars after trim}`
  - `{action:"accept"|"reject", kind:"direct", id}`
- The request passes through `memberPost`: same-origin, zod, services, indexes, session.
- Rate limits:
  - 30 sends per minute per user.
  - New message requests: 20 per day per user.
- Responds with the updated `{thread, messages}`.

## Notifications
- **New message request:** goes to the recipient with `category: "social"`, `type: "message_request"` and link `/messages?tab=requests`. It's deduped per pair.
- **Accepted request:** goes to the sender with `type: "message_request_accepted"`.
- New individual messages don't create notifications; they show in the inbox as unread.

## UI
### `src/app/(app)/messages/page.js`
- A server component that calls `requireUser`, renders the first state, and sets `metadata` with `robots: noindex`. The `/messages` prefix is in `PROTECTED_PREFIXES`, which covers the proxy and robots.

### `src/components/messages/Messenger.jsx`
A client component that handles:
- the tabs
- the conversation list, with unread dots
- the conversation pane:
  - history, scrolled to the newest message
  - the composer, with an optimistic "Sending…" bubble
  - Accept / Reject
- polling with `document.visibilityState` checks, every 4 s for the conversation and every 12 s for the inbox
- the mobile switch between inbox and conversation

Also in the UI:
- `loading.js` provides the loading state.
- Styles are in `messages.module.scss`, using `tokens`/`mixins` (`hover-surface`, `hover-tab`, `focus-ring`).

### Entry points
- `STUDENT_NAV` gets "Messages" (icon `chat`).
- The profile page gets a Message link.
- The team page gets "Open team chat" for members.

## Reused from the interrupted attempt
- **Kept:**
  - the pair-keyed `messageRequests` document, with the intro text stored on it (one atomic write)
  - the derived thread keys
  - the live membership check through `teams.memberIds`
  - the zod discriminated union
  - `memberPost` with its rate limit
- **Replaced:**
  - The page that refreshed every 5 s through `router.refresh` → a client `Messenger` with visibility-aware polling against `GET /api/messages`.
  - The old `MessageControls.jsx` was deleted.
- **Added:**
  - the Requests tab
  - notifications
  - unread markers
  - the intro kept in history after accept
  - entry points
  - indexes
  - tests

## Other changes
- `STUDENT_NAV` has "Messages" after "Find a Team". The F15 order is otherwise unchanged, and `tests/nav.test.js` is updated.
- `PROTECTED_PREFIXES` has `/messages`, so the proxy redirects signed-out visitors and `robots.txt` disallows it.
- Profile header: Connect and Message are stacked in one column, so long names keep their width.
- App shell, below `md`: the body grid uses `grid-template-rows: auto 1fr`.
  - Before this fix, short pages on phones stretched the sticky nav-strip row and left a blank gap of about 180 px. This affected every short page, not only Messages.
- The layout switches on the page's own width through a container query (`messages`, ≤ 860 px), not the viewport, because the sidebar takes 264 px.

## Verification (2026-11-23)
### Automated
- `tests/messages.test.js` runs on an in-memory replica set with test-only data: 9 tests across the five required flows, plus the schema.

| # | Flow | Result |
|---|---|---|
| 1 | Connected members exchange messages. Both sides resolve to one derived thread, with no request document. Unread is set, then cleared when the conversation is opened. | Pass |
| 2 | An unconnected member sends one request. A follow-up gets 409 `request_pending`. The recipient can't reply first (`request_incoming`), and the sender can't accept their own request. The request shows in the recipient's Requests tab with a notification. No connection is created. | Pass |
| 3 | Accept opens the chat, with the intro first in the history. Deciding twice gets 409. Reject blocks both sides. A later connection reopens the same thread with no new request. Removing the connection blocks it again (current state). | Pass |
| 4 | The creator has the chat at once. A pending join request gives 404. Acceptance gives access with full history. Leave and remove both give 404 on read and send, and the chat drops out of the inbox. A team created before F16 works. | Pass |
| 5 | An outsider reaches only their own pair. Team read and send give 404. Unknown, malformed, self and wrong-kind IDs give 404. A third party can't decide a request. 12 concurrent cross-requests produce 1 request and 11 × 409. 3 concurrent decisions produce 1 applied. | Pass |

- `npm test`: 133/133 pass.
- `npm run build`: compiles cleanly; `/messages` and `/api/messages` are dynamic.

### Signed in, production build
- **Setup:** an isolated in-memory database run by a scratch script that dies with the process, holding three test-only students. A and B are connected, C is unconnected, and A and B share a team.
- **C → A message request:**
  - The Message button on A's profile opens the request composer.
  - After sending, the pane shows "Request sent" and the inbox updates by polling, with no reload.
  - `POST` follow-up → 409 `request_pending`.
  - C accepting their own request → 409.
  - An unknown team ID → 404.
- **A's side:**
  - The bell shows 1 and Requests shows 1, with Accept and Reject.
  - Accepting keeps the "Message request" intro at the top of the history.
  - Sending with Enter works.
- **Team chat:**
  - "Open team chat" on the team page leads to a chat with "2 members" and a link back to the team page.
  - A message sent there shows up in the inbox preview.
- **Outsider:** C opening A's team chat URL sees "Conversation unavailable".
- **Layout:**
  - 1440 px: two panes.
  - About 800 px (narrow pane): one pane.
  - 375 px: one pane, with "Back to inbox".
  - No horizontal overflow (`scrollWidth` 375).
  - The composer textarea shows the focus ring.
- **Signed out:** `/messages` → 307 to `/login?next=/messages`, and `GET /api/messages` → 401.
- **Live server (`:3000`):** health reports the database up. `/api/messages` → 401 and `/messages` → 307. The new indexes are created by `ensureIndexes` on first use. No data was written.

### Gaps
- **Real accounts:** no two real student accounts could message each other on the live database, because SMTP isn't configured and student sign-up can't complete. This is the same blocker as F05–F13.
- **Real-time:** updates come from polling (4 s for the open conversation, 12 s for the inbox), not push. Latency is bounded by those intervals.
- **API routes:** the route handlers themselves (session and zod wiring) were exercised in the browser, not in the automated tests. The tests call the server module the routes use.
- **Not done:**
  - Screen-reader testing (only structure was checked: a `role="log"` live region and labelled controls).
  - Lighthouse on `/messages`.
