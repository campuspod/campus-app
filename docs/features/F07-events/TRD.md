# F07 — TRD

## Files
- `src/lib/shared/event-options.js`: categories, date windows, limits.
- `src/lib/server/events.js`:
  - `createEvent`, `updateEvent`, `publishEvent`, `cancelEvent`
  - `discoverEvents`, `getEventView`, `myEvents`
  - `registerForEvent`, `cancelRegistration`
  - `organizerEvents`, `eventAttendees`
- `src/lib/server/schemas.js`: `eventValuesSchema`, `eventOrganizerActionSchema`, `eventStudentSchema`.
- APIs:
  - `POST /api/organizer/events` (create)
  - `POST /api/organizer/events/[id]` `{action: update|publish|cancel}`
  - `POST /api/events/[id]` `{action: register|cancel}`
- Pages:
  - `(app)/events/page.js` (tabs), `(app)/events/[id]/page.js`
  - `(roles)/organizer/events/page.js`, `new/page.js`, `[id]/page.js`, `[id]/edit/page.js`
- Components: `EventArt`, `EventForm`, `EventActions`.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `events` | `{title, summary, description, category, mode, location, startsAt, endsAt, registrationClosesAt, capacity\|null, joinLink, registeredCount, status: draft\|published\|cancelled, cancelReason, organizerIds[], version, createdAt, updatedAt}` | `{status, startsAt}`, `organizerIds` |
| `eventRegistrations` | `{eventId, userId, status: registered\|cancelled, createdAt, cancelledAt}` | `{eventId, userId}` unique partial (`status: registered`), `{userId, status}` |

## Register (transaction)
1. Insert the registration. A duplicate key means you're already registered → 409.
2. `events.updateOne`:
   - match `{_id, status: published, registrationClosesAt > now, $or: [{capacity: null}, {$expr: {$lt: ["$registeredCount", "$capacity"]}}]}`
   - then `$inc registeredCount`
   - a miss → abort and 409 `full` / `closed`.

Cancelling a registration sets it to cancelled and decrements `registeredCount`, in one transaction.

## Checks
- Vitest:
  - organizer-only create and ownership
  - date validation
  - register, duplicate, cancel and re-register
  - capacity under concurrency
  - closed and cancelled events
  - discover filters
  - the joining link is hidden until registered
  - attendees are visible to the organizer only
- Manual: guards, build.

## Implementation notes
- "Events" in the app nav now links to `/events`, and `PROTECTED_PREFIXES` covers `/events`. `/explore` keeps the public listing and links through login.
- The organizer shell nav gains "My events". Event management lives under `/organizer/events/*`. The organizer role is checked in the layout, and event ownership is re-checked on every read and write.
- Capacity can't be lowered below the current registered count (422).
- The S08 "Date" filter uses windows: this week (starts within 7 days), this month (within 31 days), later.
- There are no event images (uploads need storage). Each card uses a generic category panel. The featured banner reuses the stock campus photo, decoratively (`alt=""`).

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 64/64. The new `tests/events.test.js` (replica set) covers:
  - only organizers can create, another organizer gets 403, drafts are hidden from students
  - date, capacity and https link validation
  - register, duplicate → 409, cancel, cancel again → 409, re-register
  - the joining link is hidden until registered; the attendee list is visible to the organizer
  - **8 concurrent registrations for 3 seats → exactly 3**, with `registeredCount` 3; capacity can't go below that count
  - a cancelled event refuses registration; a closed registration refuses it too
  - Discover filters (text, category, mode, week/later), with regex input treated literally
- Production build against the live database ✅:
  - `/events*` and `/organizer/events*` redirect to login when signed out.
  - The RSVP and organizer APIs return 401 without a session and 403 cross-origin.
  - `/explore` shows the empty state, and `robots.txt` disallows `/events`.
- **Pending**: the signed-in visual check at 1280 and 375 px, and live RSVPs, which need student accounts and therefore SMTP.
