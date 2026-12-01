# F03 CMS — TRD

## Files
- `src/lib/shared/cms-fields.js`: field definitions for brand and landing, with defaults equal to the shipped copy.
- `src/lib/shared/validators.js`: `rules.link`.
- `src/lib/server/cms.js`:
  - `getSiteContent(key, {draft})`, cached by tag `cms:<key>`
  - `saveDraft`, `publishDraft`, `discardDraft` (version-checked)
- `src/lib/server/content-items.js`, shared by announcements and placements:
  - `listItems`, `createItem`, `updateDraft`, `transition` (publish / unpublish / archive), each with an audit entry
  - `activeItemsFor(user, kind)`
- APIs:
  - `POST /api/admin/content/[key]` `{action: save|publish|discard, version, values?}`
  - `POST /api/admin/[kind]` (create), where `kind` is `announcements` or `placements`
  - `POST /api/admin/[kind]/[id]` `{action: update|publish|unpublish|archive, version, values?}`
- Pages:
  - `/admin/content`, `/admin/content/preview`, `/admin/announcements`, `/admin/placements`
  - `/home` gains the announcements list and the Promoted rail.
- Components: `LandingView` (the landing page body taking a content object), `PromotedCard`, the admin forms.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `settings` | `{_id:"brand"\|"landing", draft:{…}, published:{…}, version, updatedAt, updatedBy, publishedAt, publishedBy}` | `_id` |
| `announcements` | `{title, body, link?, audience:"all"\|collegeId, startsAt, endsAt?, status, version, createdBy, createdAt, updatedAt, publishedAt?}` | `{status, startsAt}`, `{audience}` |
| `placements` | `{sponsor, kind, title, link, theme, art, audience, startsAt, endsAt, status, version, …}` | same |

## Rules
- Writes are conditional on `{_id, version}`. A non-matching write → 409 `stale`.
- Item updates also require `status:"draft"`.
- Transitions:
  - publish: draft → published
  - unpublish: published → draft
  - archive: draft or published → archived
- Each transition is a conditional update on `{_id, status, version}` plus an audit insert in one transaction.
- Settings publish copies `draft` to `published`, then calls `revalidateTag("cms:<key>", {expire:0})` and `revalidatePath("/", "layout")`.
- Values are validated with zod. Brand and landing fields are length-limited plain text, rendered as React text (never HTML). Links go through `rules.link`.
- A college audience must be an approved college id.
- Active filter: `status:"published"`, `startsAt <= now`, `endsAt` missing or later than now, and `audience` in `["all", user.collegeId]`. Placements are capped at 3 and announcements at 5.

## Checks
- Vitest:
  - settings: version conflict, publish copies draft, discard
  - items: create → update → publish → edit refused → archive, plus a stale version
  - the active filter (audience, window, status)
  - the link rule
- Manual: build, 401/403/503, public landing still renders defaults when nothing is published.

## Implementation notes
- Admin pages moved into the route group `src/app/(admin)/admin/(shell)/` so `/admin/preview` can render the full-width landing page outside the admin shell. It is still admin-only and `noindex`.
- The landing page body is now `src/components/landing/LandingView.jsx`, shared by `/` (published copy) and `/admin/preview` (draft copy).
- `adminPost()` in `src/lib/server/admin.js` is now the single admin write path. It runs the same-origin check, the zod schema, readiness, indexes and the admin session, then maps typed errors to HTTP. The F02 decision route uses it too.
- The item API lives at `/api/admin/items/[kind]` and `/api/admin/items/[kind]/[id]`, where `kind` is `announcements` or `placements`.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 34/34. The new `tests/cms.test.js` runs on a throwaway `MongoMemoryReplSet` and covers:
  - draft saved without touching published content, publish with an audit entry, discard
  - a stale version → 409 with no audit entry
  - unknown fields and lengths rejected by the schema
  - the item lifecycle, including an edit refused after publish and a publish refused after archive
  - a stale version on an item, and a 422 when the end date has passed
  - a college audience that isn't approved → 400
  - the active filter (audience, start, end, draft)
  - placements: end date and link required, sponsor hidden from students
  - the link rule (`//`, `http:`, `javascript:` and URLs with credentials are refused)
- Production build against the live database ✅:
  - Every `/admin/*` page and `/home` redirects to login when signed out.
  - The CMS APIs return 401 without a session, 403 cross-origin, and 404 for an unknown section or kind.
  - The landing page renders the default copy (nothing published), with its JSON-LD and canonical intact.
  - Landing layout is unchanged at 1280 and 375 px, with no horizontal overflow.
- **Pending**:
  - The signed-in visual check of `/admin/content`, `/admin/preview`, `/admin/announcements`, `/admin/placements` and the `/home` Promoted rail. It needs the owner signed in to the browser pane.
  - The student view of announcements and placements, which needs SMTP for a student account.
