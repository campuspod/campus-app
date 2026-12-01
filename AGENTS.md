# Campus Pod — Codex rules

Entry points: `docs/STATE.md` (current item, blockers, next action) and `docs/INDEX.md` (work items, screenshot map, PRD/TRD links). Shared decisions: `docs/ARCHITECTURE.md`, `docs/DESIGN.md`.

- Write/update the item's PRD + TRD before implementing; append verification results to the TRD after.
- Never seed or fabricate data (users, colleges, events, points, ranks…) in any environment; screenshot content is layout only. Never clear a database.
  Exception (owner decision 2026-11-21): real colleges may be imported only via `npm run colleges:verify` → `colleges:import` (each website fetched and the name checked; unverified rows dropped).
  Exception (owner decision 2026-11-22): company-tagged DSA problems may be imported, published, only via `npm run dsa:verify` → `dsa:import`, from `data/dsa/problems.json`. Statements are original (never copied from LeetCode or others). Company tags come from `data/research/company-dsa/` and are labelled "reported at". Every test output is produced by the reference solution, and the verify step must pass.
- MongoDB and secrets stay server-side (`src/lib/server`, `import "server-only"`). Missing service → explicit 503 / unavailable state; no mocks, browser storage or in-memory fallbacks.
- Enforce role, ownership, college, event and assignment checks on every server read/write. Validate input with zod.
- JavaScript only (no TypeScript), SCSS only (no Tailwind): tokens/mixins from `src/styles`, page styles in `*.module.scss`.
- Every public page exports `metadata` (title, description, canonical); private/auth pages are `noindex`. Keep `sitemap.js`/`robots.js` in sync with public routes.
- Test data lives only in isolated automated tests.
- Read only the screenshot(s) the active item references.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
