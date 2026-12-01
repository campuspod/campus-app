# Design tokens — "Brick & Sand" (owner decision 2026-12-01, palette 43)

**2026-12-01 (final): the owner chose palette 43, "Brick & Sand".**

The crimson brand values were converted to brick at the same luminance. Danger reds, semantic greens and the bronze medal stay as they were.

| Use | Light theme | Dark theme |
|---|---|---|
| Buttons | `#C2553A`, with white text (4.8:1); hover `#A8452B` | `#E07A5F`, with dark text `#1A0F0B` |
| Links and accent text | `#9A3412` (7.3:1) | `#EE9A80` |
| Sand (soft fills and borders) | `#E9D8C0` | `#E9D8C0` |
| Background | warm cream `#FBF7F1` | warm brown-black `#16100D` |
| Surfaces | — | `#1F1814` and `#261E19` |

Images:
- The logo, mark and icons were recoloured to brick from the original orange files. The crimson versions are in `public/brand/original/crimson-2026-12/`.
- The landing photo is now `hero-students-brick.jpg`.

# (previous) "Crimson & Charcoal" (owner decision 2026-12-01, palette option 8)

**2026-12-01 (later the same day): the owner chose palette 8, "Crimson & Charcoal".**

The brand moved from emerald to crimson. Every emerald value in `src/` was converted at the same luminance; semantic greens (success, "Eligible", correct answers) and other section colours stay as they were.

| Use | Light | Dark |
|---|---|---|
| Buttons and links | `#BE123C`, with white text (6.3:1) | — |
| Accents | `#FB7185`, with dark text `#1A0509` | `#FB7185` |
| Decorative and logo | `#E11D48` | `#E11D48` |
| Neutrals | stay charcoal and white | stay charcoal and white |

Medal 3 is bronze again; it's a semantic colour, not the brand colour.

Images:
- The logo, mark and app icons were recoloured to crimson from the original orange files. The emerald versions are in `public/brand/original/emerald-2026-12/`.
- The landing photo is now `public/images/hero-students-crimson.jpg`.

# (previous) "Black, White & Emerald" (owner decision 2026-12-01)

**2026-12-01:** The owner switched the brand colour from orange to **emerald green, with black and white**.

- **Code colours:** every orange in `src/` (tokens, module styles and inline SVG colours) was moved to emerald (hue 160°) at the **same relative luminance**. That's 418 values. Every WCAG contrast ratio below is therefore unchanged. Read the hex values in `src/styles/_tokens.scss`.
  - `$orange` is now #29AE82.
  - `$primary` is now #0E7D58.
  - `$brand-tint` is now #E5F7F1.
  - The table below still shows the old orange values and names; token names such as `$orange` are kept.
- **Image assets:** the logo, the mark, `src/app/icon.png` and `apple-icon.png` were recoloured the same way. The originals are in `public/brand/original/orange-2026-11/`.
- **Landing photo:** it now uses `public/images/hero-students-emerald.jpg`. Only strongly saturated orange was changed, so skin tones are untouched.

**Dark theme everywhere (2026-12-01, owner: "sab par banao").**
- **Theme-aware tokens.** `$bg`, `$surface`, `$surface-2`, `$hover-fill`, `$ink`, `$muted`, `$line`, `$line-strong`, `$primary`, `$brand-tint`, `$accent-soft`, `$accent-line`, `$success` and `$danger` are now CSS variables (`--t-*`). Each has its light value as the fallback, so light pages are unchanged. Use `$<name>-hex` inside Sass colour functions.
- **Where the dark values apply.** `globals.scss` sets them under `html[data-theme="dark"]`, on these containers:
  - `[data-themed]`: every member page `<main>`
  - `[data-home]`
  - `[data-shell-theme]`: the admin, faculty, organizer and judge shell, the public footer, and the community and legal pages
- **The light/dark switch** shows on every member page and in the role shells.
- **`$deep`** stays charcoal for dark panels. Text that used it now uses `$ink`.
- **White text on `$primary`.** In dark, `$primary` is light emerald, so text on it uses `$surface` instead.

Earlier note: the owner chose the landing page's charcoal-and-orange look for the whole site; this replaces the earlier Ocean & Mustard teal. Orange is the logo's pencil-tip colour. There is no burgundy anywhere except the logo file. The calm layout is unchanged: a soft canvas, white cards with gentle shadows, and one colour per section.

| Token | Value | Use |
|---|---|---|
| `$bg` | #F6F5F3 | page canvas |
| `$surface` / `$surface-2` | #FFFFFF / #F9F8F6 | cards / quiet panels, table heads |
| `$hover-fill` | #F1EFEC | neutral hover |
| `$orange` / `$orange-hover` | #F97316 / #FB8A3C | `.btn-primary` fill; icons on dark backgrounds |
| `$on-orange` | #1A0D03 | text on `$orange` (7.6:1). White on this orange is only 2.8:1, so never use it. |
| `$primary` / `$primary-hover` | #C2410C / #9A3412 | burnt orange for links, active text, tabs and focus. It is 5.2:1 on white, and white text on it is 5.2:1. |
| `$deep` / `$ink` | #1C1917 | charcoal: text, selected segments, dark panels |
| `$brand-tint` | #FFF1E6 | soft orange wash |
| `$accent` / `$accent-soft` / `$accent-line` | #FDBA74 / #FFF6EE / #FBD5B5 | soft orange fills (text on them is `$deep`), chips, notices. These were the `$gold*` tokens. |
| `$muted` | #57534E | secondary text (7:1 on bg) |
| `$line` / `$line-strong` | #E7E5E2 / #D6D3CF | borders |
| `$panel-dark` | charcoal with an orange glow | promo cards, quiz hero, banners (same feel as the landing page) |
| `$accents` | coral, apricot, amber, sage, teal, sky, indigo, lilac, slate | section colours (tile bg / fg pairs) |
| radius | 10 controls · 14 cards · 20 large · 999 buttons, chips, search | |
| shadows | `$shadow-xs/sm/md/lg` | |

Type: headings use **Plus Jakarta Sans** (400–800, plus italic) in `$ink`; the `display()` mixin renders 85 % of the size passed. Editorial headings use **Source Serif 4** (Hackathons, Events). Body text is **Inter** 16/1.55.

Section colours (side nav tiles and the Home "Jump in" shortcuts; set in `src/lib/shared/nav.js`):

| Section | Colour |
|---|---|
| Home | apricot |
| Rankings | amber |
| Quizzes | sky |
| Learning | lilac |
| Practice | indigo |
| Hackathons | coral |
| Explore | teal |
| Teams | sage |
| Messages | sky |
| Events | teal |
| DSA | slate |
| Rewards | amber |

Use `@include accent-tile(name, size)` for new tiles.

Buttons are pills:
- `.btn-primary`: bright orange with charcoal text.
- `.btn-accent`: soft orange with burnt-orange text. It was called `.btn-peach` before.
- `.btn-outline`: neutral.
- `.btn-ghost`: neutral hover.

The CMS placement theme keys `burgundy` and `peach` are kept because they are stored values. They now render as charcoal and soft orange.

## Landing page — light and dark themes (owner designs, 2026-11-30)
One layout, built from the owner's two mockups (light and dark).

**Theme:**
- `<html data-theme="light|dark">` is set before paint by `THEME_SCRIPT` (`src/lib/shared/theme.js`). It uses the visitor's saved choice in the `cp-theme` cookie (a display preference only), otherwise their system setting.
- The sun/moon `ThemeToggle` in the landing header switches the theme instantly and saves the choice.
- All colours come from the `--l-*` variables on `.landing` (`landing.module.scss`), with light overrides under `html[data-theme="light"]`.
- The header reads the same variables. Auth pages (`/login`, `/register`, `/forgot-password`, `/setup/owner`), the Home Feed (`/home`), Rankings (`/rankings`), and Quiz Hub (`/quizzes`) also share `THEME_SCRIPT` + `ThemeToggle` (`html[data-theme="light|dark"]`, synced with `cp-theme`); the F17 member sections share it too (see below); detail/edit pages keep the light default tokens for now.

## Home Feed — light and dark themes (owner designs, 2026-11-30)
Dual-theme Home Feed (`#0c0c0c` dark / `#f7f5f2` light) inside `AppShell`:
- **Shell & Sidebar:** Top sticky header (`LogoMark` + `Campus Pod`, rounded member search input, `ThemeToggle` on `/home` and `/rankings`, notification bell, account avatar menu) and a viewport-fixed, non-scrolling left sidebar keeping the exact 12-item `STUDENT_NAV` order with thin monochrome line icons (active item gets a soft orange tint + left orange bar) and a pinned bottom `My profile · View account` link.
- **Center Column:** Hidden `<h1>` (`Home feed`), optional active sprint card and `Complete your profile` banner (when incomplete), post `Composer` (`Photo`, `Code`, `Achievement`, `Poll`), and post cards with heart-like, comment, and copy-link share actions (greeting header and 4 quick-action shortcut tiles removed per owner request 2026-11-30).
- **Right Rail (real DB data only, zero fabricated entries):** `College Rankings` (live top 3 with `College` / `Regional` / `India` scope tabs, or honest empty state), `Upcoming Events` (published upcoming events with `Register` link, or honest empty state), `Your Learning Activity` (7-day progress ring + real DSA, Quiz, and Module counts), plus any admin-published paid `PromotedCard` placements.

## Rankings — light and dark themes (owner design, 2026-11-30)
Dual-theme Rankings page (`/rankings`) sharing `AppShell`'s `--app-*` palette (`#0c0c0c` dark / `#f7f5f2` light) and header `ThemeToggle`:
- **Top Hero Row:** `Rankings` H1 + lead subtitle on the left beside the horizontal `CLIMB THE LEADERBOARD` banner (`Compete. Learn. Get Recognized.` with orange accent + non-cartoonish hairline SVG waves and thin vector trophy/star emblem — dark gradient in dark mode, warm porcelain-apricot card in light mode).
- **Controls Row:** Active orange pill `Students` / `Colleges` tabs with icons on the left; `Period:` and `Scope:` dropdown selectors + outlined `How points work` trigger button on the right (opens the `How Points Work` modal `<dialog>` popup).
- **2-Column Content Grid (real DB data only):**
  - Left (~62%): Leaderboard panel (`<Scope> Student Rankings` / `College Standings`) with rank medals (`1` gold, `2` silver, `3` bronze), student avatar + program/year + college column + `pts` total with subtle `Q · D` breakdown, footer count + `View full leaderboard` toggle when >10 rows, or honest empty state when zero standings exist.
  - Right (~38%): 3-column KPI strip querying exact DB counts (`Active Students` verified with college, approved `Colleges`, and `3 Ranking Levels`), and cross-tab `College Standings` CTA card (`How Points Work` opens via the toolbar modal popup instead of duplicating inline).

## Quiz Hub — light and dark themes (owner design, 2026-11-30)
Dual-theme Quiz Hub (`/quizzes`) sharing `AppShell`'s `[data-themed="true"]` palette (`#0c0c0c` dark / `#f7f5f2` light) and header `ThemeToggle`, keeping the same layout structure across both themes:
- **Hero Banner:** `QUIZ HUB` eyebrow, `Practice. Compete. Improve.` headline + subtitle beside subtle geometric perspective grid & thin vector trophy artwork.
- **Challenge Row:** `Daily Quiz` card (lightning icon + warm orange wash + primary `Start Quiz` / `Continue` / `Review` CTA) and `Weekly Quiz` card (calendar icon + outlined CTA), with honest empty states when no quiz is open.
- **Middle Row:** `Practice by Subject` 6-tile bar (`DSA`, `DBMS`, `OOPs`, `CN`, `OS`, `More` → live `/practice?skill=...` links) and `Your Progress` card (`This Month` SVG progress ring + real Quizzes, Accuracy, and Points computed from `quizAttempts`).
- **Bottom Row:** `Recent Attempts` table (linked quiz, `Daily`/`Weekly` badge, score, accuracy, `+Points`, date; honest empty state if none) and `Top Performers` card (top 3 live India standings from `studentStandings`, or honest empty state) linking to `/rankings`.

## Member sections — light and dark themes (F17, owner request 2026-11-30)
Personalized Learning, Question Practice, Hackathons (+ My Hackathon), Explore (`/students`), Find a Team, Messages, Events, Company DSA and Rewards now follow the same `[data-themed="true"]` palette and header `ThemeToggle` as Home, Rankings and Quiz Hub.
- **Hero:** a slim band (owner request 2026-11-30: ~12 px vertical padding, 19–23 px title, actions beside the copy on wide screens); shared `PageHero` (`src/components/app/PageHero.jsx`) — Quiz Hub hero gradient, short plain-text section label, title, lead, thin line-art (perspective floor, dotted orbit rings, one section glyph), optional actions (`hero.cta` orange, `hero.ctaGhost` outlined). Messages uses the slim `compact` variant.
- **Controls:** segmented pill tabs with an orange active pill (Hackathons/Events, Teams, Explore scope, Messages inbox), filter rows sit in one bordered card, 14 px cards with `hover-card`, display-font card titles (16–18 px), 7 px status/difficulty tags, tabular numbers.
- **Shared pieces:** `globals.scss` re-points `.btn-*`, `.input`, `.label`, `.chip`, `.form-alert` to `--app-*` inside themed pages; `accent-tile` turns into a deep translucent tile in themed dark via `--app-tile-keep`.
- Detail/edit pages share these stylesheets but are not themed yet; they render exactly as before in light.

## Auth pages — light and dark themes (owner designs, 2026-11-30)
Auth pages support both dark and light themes via `THEME_SCRIPT` + `ThemeToggle` (`html[data-theme="light|dark"]`, synced with `cp-theme`), with dedicated layouts matching the owner's mockups:
- **`/login` (and `/forgot-password`, `/setup/owner`) via `AuthShell`:**
  - Full-bleed atmospheric sweeping curves with crisp orange rim glow in dark mode and soft warm porcelain/peach folds in light mode.
  - Left showcase: dash + `THE STUDENT COMMUNITY PLATFORM` eyebrow, `Build. Compete. Learn. Grow.` (`Grow.` orange), lead copy, and 4 compact feature tiles (`Hackathons`, `Quizzes & DSA`, `Find Teams`, `Rewards`).
  - Right column: centered `LogoMark` + `Campus Pod` wordmark above the frosted glass card (`max-width: 444px`), leading icons inside inputs, `Forgot password?`, orange gradient `Log in →` button, `or continue with` divider + Google/GitHub buttons (explicit `503` unavailable notice until OAuth credentials are configured), and `New here? Register` link.
- **`/register` via `RegisterShell` (owner dark & light register mockups + shared `AuthBackdrop`, 2026-11-30):**
  - Uses the same full-bleed dark/light sweeping curve backdrop (`AuthBackdrop`) directly behind the left text column (transparent background, no card border or concentric circles): `LogoMark` + `Campus Pod`, `BUILT FOR STUDENT AMBITION`, `Your campus. Your potential. Your next move.`, 3 checkmarks (`Build real projects`, `Compete and learn`, `Find your people`), and bottom tagline `Learn. Collaborate. Compete. Grow.`.
  - Right column: top-right `ThemeToggle` + `← Back to home`, `GET STARTED` / `Create your account.` / `Your student journey starts here.` header above the registration card (college email + orange `Send code`, detected-college strip with inline `College not listed?` trigger, 6-box code + `Verify email`, side-by-side `Mobile number (optional)` and `Password`, `Complete registration`, `Already registered? Log in`). Clicking `College not listed?` (or submitting an unlisted domain) opens the `College not listed?` modal `<dialog>` popup (3-column inputs + outlined orange `Submit for approval` button).

**Sections:**
1. **Hero** (restored to the earlier design, owner request 2026-11-30): always dark in both themes.
   - The near black-and-white photo (`hero-students-orange.jpg`, orange arc, CAMPUS POD sign) sits at the top right and fades into the dark.
   - "Build. Compete. Learn." in white, "**Grow Together.**" in orange, the lead, "Get Started Free" and "Watch Overview".
   - The header keeps its dark-theme colours over the hero.
2. **Feature strip (#features):** six links with dividers.
3. **How It Works:** intro on the left, four steps with arrows. In the dark theme the steps sit on cards.
4. **#community:**
   - The College Leaderboard card, which is dark in both themes. It shows published standings only.
   - "Turn Practice into **Real Progress.**", Practice Now, and a 3D code tile.
5. **Why Campus Pod (#why):** four points next to a laptop illustration of the member home.
6. **Closing band:** "Ready to Build, Compete and Grow with Campus Pod?"
7. **Themed footer:** logo, tagline and page links.

**Left out of the mockups on purpose (no fabricated data, owner rules):**
- the "10,000+ Students" avatars line
- the sample leaderboard names
- the "What Students Say" review
- sample numbers and names in the laptop screen, which shows labels and placeholder bars instead
- social icons, until real profile URLs exist
- the pill badge (see "No pill badges")

**Copy:** CMS fields `heroLine1`, `heroLine2`, `heroAccent`, `heroLead`, `howTitle`, `practiceTitle` (its last two words are orange) and `practiceLead`.
## Logo (owner-supplied, 2026-11-21; recoloured orange 2026-11-30)
- **2026-11-30:** the owner asked to change only the logo's colour and keep its design. The burgundy parts are now orange #FD7300, and the pencil tip is light amber #FFC078 so it still shows against the orange.
  - This applies to the lockup, the mark, `icon.png` and `apple-icon.png`.
  - The burgundy originals are kept in `public/brand/original/`.
  - The recolouring script recolours pixels only; shapes and anti-aliasing are unchanged.
  - The same logo is used on light and dark backgrounds, including the landing header and the About band.
- Source: the `logo` file in the repo root (PNG, 2172×724, transparent). It shows the "CP" monogram with a pencil tip next to the "Campus Pod" wordmark, in burgundy with an orange tip.
- Web assets (trimmed, near-white specks removed):
  - `public/brand/campus-pod-logo.png`: full lockup, 1114×240.
  - `public/brand/campus-pod-mark.png`: monogram only.
  - `src/app/icon.png`: 512 px favicon, transparent.
  - `src/app/apple-icon.png`: 180 px, on `#FBF5EF`, because iOS ignores transparency.
- `<Logo>` shows the lockup when the CMS site name is "Campus Pod". If an admin renames the site, it shows the monogram beside the live name, so the image never contradicts the published brand.
- Heights: 38 px in headers, 30 px on phones and in the footer, up to 60 px on auth pages. The logo is also used in the share image and the JSON-LD `Organization.logo`.
- The orange version reads on both light and dark backgrounds.

## Accessibility adjustments (F14)
- Landing headline accent: **#FD7300** on #0F0F11 (6.4:1). Landing buttons keep white text on #FD7300 (2.8:1) by owner decision. The share image keeps the original peach because it's decorative.
- Input placeholder: **#6B757A** (4.7:1 on white). Top-bar search placeholder: #6F686C (4.7:1 on #F1EFEB).

## Hover system (consistent interactions)
Mixins live in `src/styles/_mixins.scss`. Every hover:
- uses the same 0.15 s transition
- applies only on pointer devices (`@media (hover: hover)`)
- never applies to the current or selected item (`aria-current`, `data-checked`) or to disabled controls

| Element | Mixin / class | Hover look |
|---|---|---|
| Buttons | `.btn-*` | Primary → `burgundy-hover`; outline → `surface-2` fill; peach → slightly deeper blush; ghost → `hover-fill`. All get a soft shadow, and a 1 px press on `:active`. |
| Rows, menu items, nav items, icon buttons, pill tabs, segmented options | `hover-surface` | neutral `hover-fill` background, text to `ink` |
| Inline text links (names, breadcrumbs, "View profile", "How points work") | `hover-link` | burgundy plus an underline (offset 3 px) |
| Whole-card links (landing panels, Home shortcuts, organizer and admin list rows, reward cards) | `hover-card` | stronger border, `shadow-md`, 2 px lift |
| Underlined tabs (teams, profile, admin tabs) | `hover-tab` | burgundy text and a grey underline hint |
| Destructive text buttons ("Remove", "Delete") | local | underline only; stays red |

New interactive elements must use one of these. Don't add ad-hoc `:hover` rules.

## No pill badges or eyebrow labels (owner decision 2026-11-30)
- Don't add decorative pill labels such as "The Student Community Platform" or "On Campus Pod" above headings or on cards.
- The paid-placement "Sponsored" disclosure stays, but as plain small uppercase text, not a pill.
- Functional markers are a different thing and are kept: unread counts, skill tags and status chips.

## Popups, not browser alerts (owner decision 2026-11-23)
- **Never** use the browser's `alert()`, `confirm()` or `prompt()`.
- **Use** the in-app popups from `src/lib/client/dialog.js`. Each returns a promise.
  - `await confirmDialog({ title, message, confirmLabel, cancelLabel, tone })` resolves `true` or `false`.
  - `await alertDialog({ title, message })`.
  - `await promptDialog({ title, message, label, maxLength })` resolves the text, or `null` if cancelled.
- **Rendering:** `<DialogHost />` in `src/app/layout.js`, built on a native modal `<dialog>`:
  - Focus stays inside it and returns afterwards.
  - Escape or a backdrop click cancels.
- **Destructive actions** (delete, remove, archive, leave, cancel) use `tone: "danger"`, which gives a red confirm button with focus starting on Cancel.
- **Labels:** say what happens ("Delete post", "Keep my seat"), not "OK".
