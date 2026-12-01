# F00 Foundation — PRD

**User / goal**: A visitor opens Campus Pod (wordmark "Campus Pod") and can read the landing page, navigate, and use the log-in / create-account screens on desktop and phone — before any database is configured.

**Scope**: design tokens and shared components; landing (S01); log in, create account, college-not-listed, forgot-password screens (S03); responsive public header/footer; shared empty / no-match / unavailable / error state component; app-shell layout component for later items; protected-route guard.

**Out of scope**: persistence (F01), CMS editing (F03).

## Primary flow
1. Landing: hero → "Create account" (→ `/register`) or "Explore opportunities" (→ `/explore`).
2. Feature panels link to Hackathons & events and Find a team discovery.
3. Practice section shows the college leaderboard panel — real published standings only.
4. Reward band → Register.
5. `/login` and `/register` are separate routes with dedicated dual-theme (dark & light) layouts sharing `AuthBackdrop`: `/login` shows the sweeping atmospheric showcase + frosted glass Log in card (`AuthShell`); `/register` shows the clean left editorial text + `Create your account.` form card (`RegisterShell`) with a `College not listed?` modal popup.

## Empty / error states
- No database: leaderboard panel says standings are unavailable until the platform is connected; `/explore` shows "Opportunities unavailable". Forms keep input and explain saving is unavailable (API 503).
- Database but no standings: "No standings published yet."
- Unknown college domain: prompt to submit the college for review.

## Acceptance criteria
1. `npm run build` and `npm start` succeed with no `MONGODB_URI`.
2. Landing matches S01 hierarchy: header (wordmark, Explore, Log in, Register), editorial hero with peach "together.", two feature panels, practice section + leaderboard panel, burgundy reward band, footer.
3. No sample people, scores or fake metrics appear anywhere; leaderboard never shows a rank without published data.
4. `/login` and `/register` match the 2026-11-30 dark/light designs cleanly on separate routes: `/login` displays only the Log in card (college email + leading icon, password + leading icon + eye toggle, Forgot password, `Log in →`, `or continue with` Google/GitHub buttons returning 503 when unconfigured, `New here? Register`), alongside the left platform showcase and top-right theme toggle + Back to home; `/register` displays the text-only left ambition column + `Create your account.` card (email + Send code, detected-college strip with `College not listed?` trigger, 6-box code + Verify email, side-by-side optional mobile + password with reveal, disabled Complete registration) + `College not listed?` 3-column modal `<dialog>` popup.
5. Client validation: email format, 6-digit code, password ≥ 10 chars, URL format — errors shown beside fields.
6. Without DB, submitting any form shows an inline "unavailable" message, keeps the input, and the API returns 503.
7. Protected routes (`/home`, dashboards) redirect to `/login` when signed out; no role switcher or bypass exists.
8. Layout has no horizontal overflow at 375 px and matches reference at 1280 px; keyboard focus is visible; inputs have labels.
9. Brand wordmark comes from one setting (`brand.wordmark`, default "Campus Pod").
10. SEO: public pages are server-rendered with unique title/description, canonical URL, Open Graph/Twitter tags; landing has Organization + WebSite JSON-LD; `/sitemap.xml` and `/robots.txt` exist; auth and private routes are `noindex` and excluded from the sitemap.
