# F16 Messages — PRD

Members can send each other direct messages, and every team has its own chat. Version 1 is text only.

## Entry points
- **Sidebar:** a "Messages" item after "Find a Team". It's the same list on desktop and on the mobile tab strip.
- **Member profile:** a "Message" button next to Connect on other members' profiles (not your own).
- **Team page:** "Open team chat", shown to current members only.

## Direct messages
1. **Connected members** can message each other straight away.
2. **One conversation per pair.** Each unordered pair of members has exactly one conversation, even if both open it at the same moment.
3. **Unconnected members** can send one introductory message, which goes to the recipient as a message request.
   - It appears in the recipient's **Requests** tab with **Accept** and **Reject**, and they get a notification.
   - While it's pending, the sender sees "Request sent" and can't send more.
   - The recipient can only accept or reject; they can't reply until they accept.
4. **Accept** opens the conversation, and the introductory message stays at the start of its history.
5. **Reject** blocks further messages while the two members aren't connected.
6. **Connecting later** (an accepted connection request, F04) opens messaging immediately in the same conversation, with no new message request. This is worked out on the server from the current connection state on every read and write.
7. **Separate from connections.** A message request and a connection request are separate actions; neither one creates the other.

## Team chats
- Every team has a chat from the moment it's created. The creator can use it at once.
- Access follows current team membership (`teams.memberIds`):
  - Joining gives access to the existing chat and all its history.
  - A pending join request gives no access.
  - Leaving or being removed revokes access straight away.
- Existing teams get a chat automatically; there's no setup step and no separate membership list.

## `/messages`
- **Tabs:** Direct messages, Requests (with a count of pending incoming requests) and Team chats.
- **Conversation pane:** the history (latest 100 messages), plus a text composer (Enter sends, Shift+Enter adds a new line, limit 2,000 characters).
- **Live updates:** new messages and requests appear without a manual refresh. The page polls while it's visible: every 4 s for the open conversation and every 12 s for the inbox.
- **Mobile:** you see either the inbox or the conversation, with a "Back to inbox" link.
- **States:**
  - Empty: no conversations, no requests, no teams, or no conversation picked.
  - Loading.
  - Sending: the button shows "Sending…" and the message shows as pending.
  - Error: the message isn't sent and your text is kept.
  - Unavailable (503).
  - Each request state: sent, received, declined.
- The page is private and `noindex`.

## Acceptance
- AC1: Connected members can exchange messages.
- AC2: An unconnected member can send one request and then has to wait; follow-up messages are refused.
- AC3: Accept opens the chat and keeps the introductory message. Reject blocks messages. A later connection reopens messaging without a new request.
- AC4: The team creator has the chat at once. A new member gets access, including history. Leaving or removal revokes it. A pending join request doesn't grant access.
- AC5: Outsiders can't read or send by URL or through the API. Concurrent actions don't create duplicate conversations or requests.
