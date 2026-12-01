# F31 — TRD: Community, Terms and Privacy

## Code
- **`src/lib/server/loaders.js`**
  - `getApprovedColleges()` loads the approved colleges and returns `{name, region}`, sorted by name.
  - It uses the shared `load()` helper, so the result is `ok`, `empty`, `unconfigured` or `error`.
- **Pages:**
  - `src/app/(public)/community/page.js` (`revalidate = 300`)
  - `src/app/(public)/terms/page.js` (static)
  - `src/app/(public)/privacy/page.js` (dynamic, because it reads the `CONTACT_EMAIL` env variable on the server)
  - Each page exports `metadata` with a title, description and canonical URL.
- **Shared parts:**
  - `src/components/public/InfoPage.jsx` has `InfoHero` and `LegalBody`, which supplies a table of contents.
  - `info.module.scss` uses the theme-aware tokens. Its `<main data-shell-theme="true">` follows light and dark; the hero band is dark in both themes.
- **Navigation:**
  - `PublicHeader`: Community goes to `/community` (with `aria-current`), and the theme switch shows on `community`, `terms` and `privacy`.
  - `PublicFooter` and the landing `FOOTER_LINKS` link to Community, Terms and Privacy.
- **Registration:** the agreement line with links sits in `AuthScreen` on the register step.
- **Site config:** `PUBLIC_ROUTES` gains `/community`, `/terms` and `/privacy`. `sitemap.js` reads `PUBLIC_ROUTES`.
- **`.env.example`:** gains `CONTACT_EMAIL` (optional, public contact address).

## Tests
- `tests/e2e/functional/zz-mvp-kit.spec.js` checks that:
  - `/community` lists approved colleges from the isolated DB (the two `*.e2e.test` colleges)
  - `/terms` and `/privacy` render
  - the canonical URLs are correct
  - the footer links work
- The theme audit covers the three new routes automatically, because routes are discovered.

## Verification
_(appended after implementation)_
