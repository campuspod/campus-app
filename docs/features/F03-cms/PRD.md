# F03 CMS: brand, landing copy, announcements, sponsored placements — PRD

References:
- S01: landing sections whose copy becomes editable.
- S02: the "Promoted" rail with "Sponsored" cards: kind, title, "View details", burgundy or peach theme, cube or arcs art.
- S18: the admin shell and its "Sponsored placements" entry.

Screenshot content is layout only.

## Problem
Admins can't change the site name, landing copy, announcements or promoted cards without a deploy. The master prompt also forbids placeholder business content, so all of these start empty or at the shipped interface copy.

## Users
Platform admins edit. Signed-in students see announcements and placements. The public sees the brand and landing copy.

## Scope
1. **Site content** (`/admin/content`):
   - **Brand:** the wordmark and tagline.
   - **Landing copy:** the hero lines and lead, the two panel titles and bodies, the practice title and lead, and the reward title and lead.
   - Each is a draft with **Save draft**, **Publish** and **Discard draft**.
   - **Preview** (`/admin/content/preview`) shows the landing page with the draft. Visitors only see published content.
   - If another admin changed the draft in the meantime, saving fails with a clear message instead of overwriting their edit.
2. **Announcements** (`/admin/announcements`):
   - Fields: title, body, an optional link, the audience (everyone, or one approved college), a start date and an optional end date.
   - Statuses: Draft → Published → Archived. Only drafts can be edited. Unpublishing returns an item to draft.
   - Signed-in students see active announcements for everyone or their own college on `/home`.
3. **Sponsored placements** (`/admin/placements`):
   - Fields: sponsor name (admin only), kind label (e.g. "Hackathon"), title, link, theme (burgundy or peach), art (cube, arcs or none), audience, a start date and a required end date.
   - Same lifecycle as announcements.
   - The form shows a live card preview.
   - Active placements appear in a "Promoted" rail on `/home`, always labelled "Sponsored". External links get `rel="sponsored noopener noreferrer"`.
4. Links must be site paths (`/explore`) or `https://` URLs.
5. Publish, unpublish and archive write an `auditLog` entry, and so does publishing site content.
6. Nothing is ever hard-deleted. Archive instead.

## Acceptance criteria
- AC1: All CMS pages and APIs are admin-only (same guards as F02). Without a database: an unavailable state and 503.
- AC2: Publishing brand or landing content updates the public site right away. Drafts never leak to the public.
- AC3: A stale `version` → 409. Editing a non-draft item → 409.
- AC4: Students only see items that are published, inside their date window, and aimed at everyone or their college. Archived and future items are never shown.
- AC5: With no content, `/home` shows honest empty states, not placeholder cards.
- AC6: Desktop and mobile layouts work, admin pages are `noindex`, and the landing SEO from F00 is kept.
