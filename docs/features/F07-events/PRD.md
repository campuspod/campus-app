# F07 Events — PRD

Reference: S08 Events (Discover / My events). Event names, photos and venues are layout only.

## Users
- Organizers (the admin-granted `organizer` role, from F05) create and run events.
- Signed-in students discover events and register.
- Event pages are member-only. `/explore` lists published events publicly and links through login.

## Scope
1. **Organizer** (`/organizer/events`, `/organizer/events/new`, `/organizer/events/[id]`):
   - Fields:
     - title, summary, description
     - category: Culture, Technology, Workshop, Environment, Sports, Career, Social
     - mode (Online / Hybrid / On campus), location
     - start, end, registration close
     - optional capacity
     - optional joining link, shown only to registered attendees
   - Lifecycle: Draft → Published → Cancelled (with a reason).
   - The organizer sees the attendee list (names only, linked to profiles), the count and remaining seats.
2. **Students:**
   - `/events`, matching S08:
     - Discover tab with a featured event (the next to start), search, and filters for category, mode and date (this week / this month / later)
     - an "Explore events" card grid
     - My events tab: upcoming and past registrations
   - `/events/[id]`: details, seats left, **Register** / **Cancel registration**. The joining link appears after registering.
3. **Art:** no uploads, so each category has a generic illustration panel. The featured banner reuses the stock campus photo, decoratively.

## Rules
- You can register while the event is published, registration is open (before it closes), and seats remain.
- One active registration per person per event. Cancelling frees the seat. You can register again until registration closes.
- Capacity is never exceeded under concurrency, because the seat count is updated in the same transaction as the registration.
- Cancelling an event blocks new registrations and shows "Cancelled" to attendees. Nothing is deleted.
- Only the event's organizers (or an admin) can edit it, cancel it or see attendees.

## Acceptance criteria
- AC1: Session required. Organizer and ownership checks on every write and on the attendee list.
- AC2: Without a database: unavailable states and 503.
- AC3: zod validation, with ordered dates (registration close ≤ start < end).
- AC4: Concurrency: the capacity test passes (N parallel registrations for K seats → K succeed).
- AC5: Empty and no-match states. No placeholder events.
- AC6: Matches S08 at 1280 px, works at 375 px, and is `noindex`.
