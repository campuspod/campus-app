# F36 — Search and answer-engine visibility: TRD

## Design
- `src/lib/shared/site.js`: `PUBLIC_ROUTES` gains `/faq`; `SOCIAL_LINKS` holds the official profiles.
- `src/lib/shared/seo.js` (pure): `pageMetadata()`, `pageGraph()`, `definition()`, `faqItems()`, `llmsText()`.
- `src/components/public/JsonLd.jsx`: prints the graph, with `<` escaped.
- `src/components/public/SocialLinks.jsx`: footer links, used by both public footers.
- `opengraph-image.js` moves from `(public)` to the `src/app` root, so its address is a stable `/opengraph-image`. Next.js replaces a parent's `openGraph` object instead of merging it, so every page names the image itself.
- `src/app/llms.txt/route.js`: static text route.
- No database, auth or API change. The CSP is unchanged (JSON-LD is data, not script).

## Tests
- `tests/seo.test.js`: page metadata, graph, FAQ markup matching the visible text, `llms.txt`, sitemap.
- Build, then check the rendered HTML of every public page, plus Lighthouse on the changed pages.

## Verification (2026-12-19, local production build)
- `npm test`: 38 files, 304 tests pass (4 new). `npm run build` is clean.
- Rendered HTML of all seven public pages: unique titles (60 characters or fewer), descriptions of 160 or fewer, `og:url` equal to the canonical, one valid JSON-LD graph each. All 11 FAQ answers in the markup match the visible text.
- `/opengraph-image`, `/llms.txt` and `/sitemap.xml` answer 200.
- Lighthouse: SEO and accessibility are 100 on `/`, `/faq`, `/about`, `/community`, `/explore` and `/terms`. `/privacy` was checked in the HTML only. Home mobile performance is 91 locally; the live site measured 95 before the change, so the two aren't comparable.
- `/community` best practices is 96 locally: the CSP upgrades a redirected prefetch to https, which localhost doesn't serve. It was 100 on the live https site before the change.
- Checked by eye at desktop width and 320 px, dark theme: no sideways scroll. The light theme wasn't checked by eye.
- These are pre-deploy results. Re-run Lighthouse on the live site after the deploy.
