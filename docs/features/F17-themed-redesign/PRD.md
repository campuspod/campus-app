# F17 Themed redesign of the member sections — PRD

Owner request (2026-11-30): redesign Personalized Learning, Question Practice, Hackathons, Explore, Find a Team, Messages, Events, Company DSA and Rewards for the dark and light themes, in the same professional, slightly premium style as Home Feed, Rankings and Quiz Hub.

## Pages
`/learning`, `/practice`, `/hackathons` (and `/hackathons/my`), `/students` (Explore), `/teams`, `/messages`, `/events`, `/dsa`, `/rewards`.

## What changes
- **Both themes.** Each page follows `html[data-theme]` like `/quizzes`: `#0c0c0c` dark / `#f7f5f2` light, and the top-bar sun/moon toggle shows on these routes.
- **One hero per page** in the Quiz Hub style: title, one-line lead, a short plain-text section label, and thin line art in the section's own motif (no cartoons, no photos of people that could be mistaken for real users), with the page's main action on the right.
- **Same card system** as Quiz Hub: 14 px cards, hairline borders, orange used only for the primary action and active states, tabular numbers, quiet muted text.
- **Shared controls** (buttons, inputs, selects, chips, alerts, state panels, section tiles) read correctly in both themes on these pages.
- Behaviour, data, routes, server checks and copy meaning are unchanged. No new data is shown, nothing is fabricated: empty states stay honest.

## Out of scope
Detail and edit pages (`/hackathons/[id]`, `/teams/[id]`, `/events/[id]`, `/dsa/[id]`, `/learning/[id]`…) keep the light theme for now; they share stylesheets, so they must still render correctly in light.

## Done when
- Each page renders with no unreadable text or light "islands" in dark mode, and is unchanged in function in light mode.
- No horizontal overflow at 375 px.
- `npm test` and `npm run build` pass.
