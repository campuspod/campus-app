# F02 Admin shell + college approvals — PRD

Reference: S18 (Admin dashboard). Screenshot names, items and times are layout only.

## Problem
Students can only register with an approved college's email domain, but no one can approve a college yet. The owner also lands on `/admin` after setup, and that page doesn't exist.

## Users
Platform admins (role `admin`, including the owner). No other role can see or call anything in F02.

## Scope
1. Admin shell (S18) has:
   - A top bar with the brand, a "Platform admin" label, the signed-in admin's initial and name, and Sign out.
   - A left sidebar: Overview, Sponsored placements, Quiz library, DSA library, Monthly rewards, Moderation, College approvals.
   - Sections that aren't built yet appear in the sidebar but can't be clicked, and are marked "Later".
   - On phones, the sidebar becomes a horizontally scrolling tab row.
2. `/admin` overview:
   - **Needs review** lists real pending college requests (newest five) with the count chip and a "Review college" link.
   - With nothing pending, it shows an empty state.
   - Reported posts and placements show up once those features exist. No fake rows.
   - **Learning content** and **Monthly reward** cards say plainly that these arrive in later items. Their buttons are disabled.
3. `/admin/colleges`:
   - Tabs: Pending / Approved / Rejected, with real counts.
   - Each request shows the college name, email domain, website and when it was submitted (and when it was decided).
   - **Approve** lets the admin edit the display name. It creates the college with that domain, after which students on that domain can register.
   - **Reject** takes an optional reason, up to 300 characters.
   - A decision is final. A rejected college can be requested again.
4. Personal email providers (gmail.com, outlook.com and so on) can never be requested or approved as a college domain.
5. Every decision writes an audit entry: who, what, when, the request, and the domain.

## Acceptance criteria
- AC1: Signed out → `/admin*` redirects to login. Signed in without `admin` → 404. API → 401 / 403.
- AC2: Without a database → the pages show an "unavailable" state and the API returns 503.
- AC3: Approving creates exactly one approved `colleges` record. If two admins approve at the same time, or the domain was already approved, the second gets a 409 and nothing is half-written.
- AC4: Rejecting leaves `colleges` untouched and records the reason.
- AC5: Both decisions write one `auditLog` entry, in the same transaction as the change.
- AC6: A personal email domain is refused at submission and at approval.
- AC7: Layout matches S18 at 1280 px and is usable at 375 px. Admin pages are `noindex`.
