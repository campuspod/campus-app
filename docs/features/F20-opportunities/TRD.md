# F20 Opportunities: TRD

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `opportunities` | `{title, organization, type: internship\|job\|fellowship\|scholarship\|program, workMode: remote\|onsite\|hybrid, location, compensation\|null, eligibility\|null, description, applyLink, sourceLink, audience: "all"\|collegeId, startsAt, endsAt (apply by), status: draft\|published\|archived, version, createdBy, createdAt, updatedBy, updatedAt, publishedAt?, publishedBy?}` | `{status, endsAt}`, `{audience}` |

## Server
- `content-items.js`: a new kind in `ITEM_KINDS`: `opportunities` (collection `opportunities`, audit `opportunity`). It reuses the existing parts:
  - `createItem`, `updateDraft` (draft only, version match) and `transitionItem` (transaction + `auditLog`)
  - `checkAudience` (approved college only)
  - the publish guard, which refuses a posting whose `endsAt` has passed
- `schemas.js`: `itemValueSchemas.opportunities = withWindow(..., endRequired=true)`.
  - Enums for `type` and `workMode`.
  - `applyLink` and `sourceLink` are checked by `rules.externalLink`: absolute `https://`, a valid public hostname, no credentials, ≤ 500 characters.
  - Optional text fields become `null` when empty.
  - The admin create and action routes (`/api/admin/items/[kind]`, `/api/admin/items/[kind]/[id]`) pick it up unchanged, guarded by `adminPost`.
- `src/lib/server/opportunities.js`:
  - `openOpportunities(db, user, {q, type, mode}, now)` returns, for the given student, postings that are published, have `audience ∈ {all, user.collegeId}`, `startsAt ≤ now` and `endsAt > now`. The search is an escaped, case-insensitive regex on `title`/`organization`. Results are sorted by `endsAt` ascending, limit 100.
  - `getOpportunity(db, user, id, now)` applies the same visibility rules but keeps ended postings, marking them `closed: true`. Otherwise it returns `null`, and the page responds 404.
  - The student view drops `createdBy`, `updatedBy`, `publishedBy`, `version` and `status`.
- `indexes.js`: `{status:1, endsAt:1}`, `{audience:1}`.

## UI
- `src/lib/shared/opportunity-options.js`: `OPPORTUNITY_TYPES` and `WORK_MODES` (`{value, label}`), plus `daysLeft`.
- `ItemsAdminPage` / `ItemManager` / `ItemForm` get the `opportunities` copy, the fields, the selects, and a row summary. `AdminNav` adds "Opportunities" (briefcase icon), and so does the admin page `/admin/opportunities`.
- `STUDENT_NAV` appends `{href:"/opportunities", label:"Opportunities", icon:"briefcase"}` after Rewards, so the owner's F15 order stays intact as a prefix.
- `/opportunities`, `/opportunities/[id]`: Server Components that reuse the Events and Hackathons styles, `PageHero` (a new `opportunities` glyph), and `StatePanel`. The route is added to `PROTECTED_PREFIXES` and to `THEMED_ROUTES`. External links use `target="_blank" rel="noopener noreferrer nofollow"`.

## Tests (`tests/opportunities.test.js`, in-memory MongoDB)
- Schema:
  - an `https` apply link and source link are required; `/path` and `http://` are rejected
  - the enums are enforced
  - apply-by must come after visible-from
- Lifecycle: create → publish → visible to students. Publishing after the deadline is refused (422). An unknown college audience is refused.
- Visibility:
  - drafts, archived, another college's, not-yet-visible and ended postings are excluded from the list
  - the detail view shows ended postings as `closed`
  - the detail view returns `null` for drafts and for other colleges
- Search and filters, sorting by deadline, escaped search input, and that the admin-only fields are dropped.

## Verification (2026-12-01)

### Automated checks
- **Tests**: `npx vitest run --no-file-parallelism` passes 192/192.
  - 183 tests were there before; `tests/opportunities.test.js` adds 9.
  - `tests/nav.test.js` is updated for the appended item.
  - The CMS tests still pass.
- **Build**: `NEXT_DIST_DIR=.next-f20 next build` is clean. It includes `/admin/opportunities`, `/opportunities` and `/opportunities/[id]`.

### Browser check
Setup:
- Production build on :3020.
- An **isolated in-memory MongoDB** holding one test college, one test-only student and one test-only admin. It was created by a scratch script and discarded afterwards.
- The posting used placeholder `example.test` links and the "Test Org" name. No real or fabricated postings were made, and the live database wasn't touched.

**Admin** (`/admin/opportunities`):
- An `http://` apply link and a missing apply-by date each showed a field error ("Use a full https:// link.", "Add the apply-by date.").
- With those fixed: **Create draft**, then **Publish**. The Published tab showed it as **Live**, with organisation · type · location (mode) · stipend, plus the apply and source links.

**Student**:
- "Opportunities" appears last in the sidebar (and in the 375 px tab row) and is highlighted when active.
- `/opportunities` showed the card: type chip, "Closing soon" (under 3 days left), location · mode, stipend, apply-by, and the count line.
- **Filters**:
  - `?type=scholarship` → "No open opportunities match these filters." with **Clear filters**
  - `?q=backend&type=internship&mode=remote` → match
- **Detail**:
  - facts, plus **Apply on apply.example.test ↗** and **Official source ↗**
  - both links have `target=_blank rel="noopener noreferrer nofollow"` and say "(opens in a new tab)" for screen readers
  - an unknown or invalid id → 404
- **Closed state**: with the posting's `endsAt` moved into the past in the isolated database:
  - the detail page shows "Applications closed" and no Apply button
  - the list shows the empty state
  - 375 px: no horizontal overflow on either page
- **Access**:
  - signed out, `/opportunities` → 307 to `/login?next=%2Fopportunities`
  - `robots.txt` disallows `/opportunities`
  - a student gets 404 on `/admin/opportunities`, and 403 `forbidden` on a valid `POST /api/admin/items/opportunities`
  - an invalid body gets 400 before the role check: the existing `adminPost` order (schema → session), noted in SECURITY_NOTES
- The console showed only the errors from these deliberate negative requests.

### Not verified
- The live site still runs the old build. The owner needs to rebuild and restart, then publish **real** postings, each with its official source.
