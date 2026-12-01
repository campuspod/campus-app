# F14 — TRD

## Files
- `next.config.mjs`: adds CSP, HSTS (production only), COOP and Permissions-Policy.
- `src/app/error.js`, `src/app/global-error.js`, `src/app/not-found.js` (SCSS), `src/app/system.module.scss`.
- `src/app/api/health/route.js`.
- `scripts/a11y-audit.mjs`: fetches rendered HTML from a running build and runs axe-core in jsdom (devDependencies `axe-core`, `jsdom`). It's an operator/CI tool, not app code.
- `scripts/ensure-indexes.mjs`: runs `ensureIndexes` against `MONGODB_URI` (index creation only).
- `docs/LAUNCH.md`.

## CSP
```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none';
base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests (prod)
```
- `'unsafe-inline'` for scripts is needed by the App Router's inline bootstrap without per-request nonces. Nonces would force every page to render dynamically, including the static landing page.
- There are no third-party scripts, and `connect-src 'self'` blocks exfiltration to other origins. Revisit with nonces if third-party scripts are ever added.
- Development keeps `'unsafe-eval'` for React refresh.

## Checks
- curl the headers on `/`, `/login` and `/api/health`.
- Browser: no CSP console errors on `/`, `/explore`, `/login`, `/register`.
- Performance via the PerformanceObserver (LCP, CLS) and the resource timing API (JS bytes) in the built app, at 1280 px and 375 px.
- `node scripts/a11y-audit.mjs`.
- `node scripts/ensure-indexes.mjs`.

## Verification results (2026-11-21)
- **Headers** ✅ (`curl -I /` on a production build):
  - CSP: `default-src 'self'`, … `frame-ancestors 'none'`, `object-src 'none'`, `upgrade-insecure-requests`
  - HSTS (2 years, `includeSubDomains`), COOP `same-origin`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`
  - No `X-Powered-By`
  - `/api/*` sends `Cache-Control: private, no-store`
- **CSP in the browser** ✅: no CSP console errors on `/`, `/explore`, `/login` or the 404 page, and all images load.
- **Health** ✅: `GET /api/health` returns 200 `{"ok":true,"services":{"database":true,"auth":true,"email":false,"uploads":false,"judge":false}}`, booleans only.
- **Errors** ✅:
  - `error.js` and `global-error.js` show a retry button and a reference digest, with no stack traces.
  - The 404 page is now SCSS (no inline styles) and returns HTTP 404.
- **Performance** (production build, local):

| Page | Viewport | LCP | CLS | Notes |
|---|---|---|---|---|
| `/` | 1280 | 0.60 s warm · 3.38 s cold | 0 | LCP element: hero photo. Cold = first-ever on-demand AVIF encode. |
| `/` | 375 | — (pane backgrounded, not reported) | 0 | Hero served at 750/828 px. No horizontal overflow. |
| `/explore` | 1280 | — (no image; text LCP not reported in background pane) | 0 | |

- **Payload**: the landing HTML is 9 KB; JS is 8 files, 145 KB encoded; the hero image is 20 KB (AVIF, w=828). TTFB is 85 ms.
- **Cold start**: `images.minimumCacheTTL` is set to 31 days, and the runbook adds a warm-up step after each deploy. Warm LCP is well under the 2.5 s target.
- **Accessibility** ✅: `npm run a11y` (axe-core 4, WCAG 2.1 A/AA + best practices, contrast excluded in jsdom) gives **0 violations** on `/`, `/explore`, `/login`, `/register`, `/forgot-password`, `/setup/owner` and the 404 page.
  - Contrast was checked by hand. **Two issues were found and fixed:**
    - the landing accent was #F4A27A at 1.89:1 → **#CC5F2E (3.70:1, large text)**
    - input placeholders were #9A8B90 at 3.25:1 → **#7D6D72 (4.88:1)**; the top-bar search uses #75666B (4.77:1)
  - Other pairs:
    - muted text 5.89:1, primary button 10.24:1, peach button 8.43:1, tags 8.53:1
    - disabled nav items 3.08:1 (exempt as disabled controls)
- **Indexes** ✅: `npm run db:indexes` against the live `campuspod` database created or verified **101 indexes across 35 collections**. No documents were written.
- **Tests** ✅: `npm test` passes 103/103.
- **Not covered here**:
  - Lighthouse CLI (no Chrome binary available to the CLI; the in-pane Performance API was used instead)
  - real-network or CDN timings
  - signed-in page audits (need a session in the pane)
  - load testing
