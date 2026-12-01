# F00 Foundation — TRD

## Routes / files
- `src/app/layout.js` (root metadata, fonts via `next/font`), `globals.scss`, `src/styles/_tokens.scss`, `_mixins.scss`
- SEO: `src/app/sitemap.js`, `robots.js`, `opengraph-image.js`, JSON-LD in landing, `robots:{index:false}` on auth/private routes
- `src/app/(public)/page.js` landing; `explore/page.js`
- `src/app/(auth)/layout.js` (inline `THEME_SCRIPT`), `login` & `forgot-password` & `src/app/setup/owner` → `AuthShell` (`auth-layout.module.scss`); `register` → `RegisterShell` (`register.module.scss`, dual dark/light theme via `ThemeToggle`)
- `src/components/brand/*` (Logo, LogoMark, Wordmark, illustrations), `src/components/ui/*` (Button, Field, StatePanel)
- `src/lib/server/db.js`, `readiness.js`, `settings.js`, `http.js`
- API (F00 boundary, F01 logic): `POST /api/account/register/{send-code,verify-code,complete}`, `POST /api/account/login`, `POST /api/account/oauth` (explicit 503 until OAuth env vars configured), `POST /api/account/password/{request,reset}`, `POST /api/college-requests`; Better Auth catch-all `/api/auth/[...all]`
- `src/proxy.js`: redirect protected prefixes to `/login` when no session cookie (real check happens server-side in each page/handler).

## Data
None created in F00. `getDb()` returns `null` when `MONGODB_URI` is unset; `getBrand()` reads `settings` doc `brand` or default.

## API rules
All handlers validate with zod, call `requireService("database")` → 503 JSON when missing. Response `Cache-Control: no-store`.

## Failure behaviour
Client forms keep state on any non-2xx; map `service_unavailable` → "Saving is unavailable: the platform database isn't connected yet."; 400 → field errors; 429 → retry-after text.

## Checks (→ AC)
- AC1: `npm run build`, `npm start` without env.
- AC2/4/8: browser at 1280×800 and 375×812, overflow check `document.documentElement.scrollWidth <= innerWidth`.
- AC3: grep for sample names; leaderboard shows unavailable/empty state.
- AC5/6: submit forms in browser; check 503 in network.
- AC7: GET `/home` → 307 `/login`.
- AC10: view-source landing has title, description, canonical, OG tags, JSON-LD; `/sitemap.xml`, `/robots.txt` valid; `/login` is `noindex`.

## Verification results (2026-11-21, no `.env.local`, `next build` + `next start`)
- AC1 ✅ build and start succeed with no env vars (Next 16.4.6, Turbopack).
- AC2/AC8 ✅ visual: landing and `/login` checked in the browser at 1280×900 and 375×812; `scrollWidth == innerWidth` at 375 (no overflow). Hero uses Pexels photos (see `public/images/CREDITS.md`), hero image is preloaded for LCP.
- AC3 ✅ leaderboard shows the "Standings aren't available yet" state; no sample names in `src` (grep).
- AC5/AC6 ✅ empty submit shows field errors; valid submit shows the inline "database isn't connected" notice and keeps the input; API `send-code` → 503 `service_unavailable` (auth).
- AC7 ✅ `/home`, `/admin/x` → 307 `/login?next=…`; `/home` renders per request (not prerendered).
- AC9 ✅ wordmark "Campus Pod" comes from `DEFAULT_BRAND`, overridable by the `settings.brand` CMS doc.
- AC10 ✅ one `h1`, title, description, canonical, OG image, JSON-LD on `/`; `/register` has `noindex, follow`; `robots.txt` and `sitemap.xml` are served.
- Extra: cross-origin POST → 403; malformed body → 400 with field errors; `/api/auth/sign-up/email` is blocked (503 now, 404 once auth is configured).
- Not measured: Lighthouse/field CWV (F14). Not run: live MongoDB/SMTP integration (no credentials).

## Verification results (2026-11-30, dual-theme auth redesign + separate `/login` and `/register`)
- Visual verification (Playwright + headless Chrome at 1440×810 dark/light and 375×812 mobile): `/login` dark and light themes match the owner's two reference mockups (sweeping glowing arcs + bottom wave backdrop, left platform showcase + 4 tiles, top-right theme toggle + Back to home, centered `Campus Pod` logo above frosted glass login card with mail/lock icons, `Log in →`, `or continue with` Google/GitHub buttons, `Register` link); `/register` renders separately with 6-box code input + Verify email aligned on one row; `scrollWidth <= innerWidth` (`overflow: false`) at 375 px; zero React hydration warnings after adding `suppressHydrationWarning` on `<html>`.
- Functional OAuth fallback: clicking `Continue with Google` calls `POST /api/account/oauth` and displays the explicit `503` notice inline (`"Google sign-in isn't configured yet. Please log in with your official college email."`).
- `node scripts/a11y-audit.mjs http://localhost:3000` ✅ 0 violations across `/`, `/explore`, `/login`, `/register`, `/forgot-password`, `/setup/owner`, `/this-page-does-not-exist`.
- `npm test` ✅ 22 test files passed, 169/169 tests passed.
- `npm run build` ✅ succeeded cleanly (81/81 static pages generated, `/api/account/oauth` compiled).

## Verification results (2026-11-30, dedicated `/register` dark & light redesign via `RegisterShell` + shared `AuthBackdrop`)
- Visual verification (Playwright + headless Chrome at `1440×860` dark/light and `375×812` mobile): `/register` dark and light themes render over the shared `AuthBackdrop` from `/login` (sweeping arc + fluid bottom wave) with frosted glass panels matching the owner's two register mockups; `/login` dark theme confirmed unchanged; mobile `375×812` `scrollWidth <= innerWidth` (`overflow: false`); `0` console errors.
- `node scripts/a11y-audit.mjs http://localhost:3000` ✅ 0 violations across all routes (`/register` passed 31 rules).
- `npm test` ✅ 22 test files passed, 169/169 tests passed.
- `npm run build` ✅ succeeded cleanly (81/81 static pages generated).
