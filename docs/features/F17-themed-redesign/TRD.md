# F17 Themed redesign — TRD

## Theme plumbing
- Each page's `<main>` gets `data-themed="true"`. `AppShell.module.scss` already switches `--app-*` to the light/dark palette when the shell `:has([data-themed="true"])`.
- `AppHeaderTheme` lists the new routes so the toggle shows there.
- `globals.scss`: a `[data-themed="true"]` layer re-points `.btn-*`, `.input`, `.label`, `.field-hint`, `.chip` and `.form-alert` to `--app-*` variables.
- `_mixins.scss`: `display()` and `eyebrow` read `var(--app-text|--app-muted, <token>)`; `accent-tile` uses `color-mix()` driven by `--app-tile-keep` (100 % light, 0 % in themed dark) so section tiles become deep translucent tiles with lighter glyphs in dark.
- Page stylesheets (`learning`, `hackathons`, `events`, `teams`, `messages`, `dsa`, `rankings` (rewards), `profile/explore`) use `var(--app-*)` instead of fixed tokens. Outside a themed page the `.shell` defaults equal the old tokens, so detail pages look as before.

## Hero
`src/components/app/PageHero.jsx` + `page-hero.module.scss`: `{label, title, lead, art, children}`; art is an inline SVG (`aria-hidden`) chosen by key (`learning`, `practice`, `hackathons`, `explore`, `teams`, `messages`, `events`, `dsa`, `rewards`). Colours come from hero variables with a dark override, matching Quiz Hub.

## Light-mode safety
- Every light-only pastel left in the page stylesheets is wrapped as `var(--app-wash|--app-warm|--st-ok-*|--st-warn-*|--st-bad-*, <original hex>)`. Those variables are defined **only** in the themed dark block of `AppShell.module.scss`, so light mode keeps the exact original colours and only themed dark pages change.
- `$primary` fills with white text are left as they are (5.2:1 in both themes). Soft-orange `$accent` fills now always use charcoal text.
- `next.config.mjs` reads `NEXT_DIST_DIR` (default `.next`) so a verification build can live in its own folder (`.next-*/` is git-ignored) and never touch the `.next` of the running `:3000` server.

## Verification (2026-11-30)
- `npx sass` compiles every changed stylesheet.
- `npm test`: 169/169 pass when run serially (`npx vitest run --no-file-parallelism`). The default parallel run hit in-memory MongoDB start-up timeouts (`Instance failed to start within 10000ms`) in 8 files; no assertion failed.
- `npm run build` with `NEXT_DIST_DIR=.next-f17` against an isolated in-memory MongoDB: compiles cleanly; all F17 routes build as dynamic pages.
- Isolated server on `:3100` (in-memory DB, nothing written to the live database): `/api/health` 200.

### Gaps
- **Signed-in visual check (light + dark, 1280 and 375 px) not done yet.** Creating a test-only owner on the isolated `:3100` server through the browser was blocked by the session's permission rules, so the pages have not been looked at signed in. This is the remaining step.
- The live `:3000` server still runs the previous build; it was not restarted.

### Change (2026-11-30): slimmer hero
Owner asked for a narrower banner: padding 12 px, title clamp(19–23 px), art 200×100, buttons 34 px and placed beside the copy above 900 px. Sass compiles; not yet seen signed in.

### Change (2026-11-30): header search as an icon
Owner asked for the top-bar search to sit in the right corner as an icon that opens the bar. `HeaderSearch.jsx` (client) renders a search button first in the header actions; clicking it slides the search field open to its left (340 px, spans the bar on phones with the close button at its right end). Escape, the close button, an outside click with an empty field, or navigation closes it; it still submits to `/students?scope=all`. The old centred form and the phone-only search link are gone.

### Change (2026-11-30): Company DSA filters
Owner asked to remove the company pill row, the "More companies" picker and the note under them, and to add a Company dropdown to the filter card. The filter card now has Company (every reported company, busiest first, with counts) · Topic · Difficulty · Status · Apply. The "reported at" label stays on each problem's preview ("Reported in interviews at: …").
