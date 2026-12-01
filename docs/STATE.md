# State

- **Current item (2026-12-01)**: MVP Kit v1.1 slices F23–F29 are built:
  - F23 My Skills
  - F24 Revision
  - F25 Study Plan
  - F26 eligibility and applications
  - F27 Interview Practice
  - F28 Placement office
  - F29 Your data

  Each has a PRD and TRD under `docs/features/`, and unit plus isolated-database tests. **Per the owner, E2E and the signed-in visual checks are on hold until they ask.**
  - The kit's own production acceptance rows still need staging evidence. These include AI tutoring and evaluation, which need an approved AI provider, and the judge, which needs `JUDGE_URL`.
  - Not adopted: the kit's PostgreSQL/Supabase schema. The stack stays on MongoDB, and the Neon URL the owner shared is unused, pending the owner's decision.
- **Current item**: F17 light/dark redesign of the member sections — built; tests 169/169, build clean; signed-in visual check in light + dark still pending (see the F17 TRD). F00–F16 are built. See `docs/INDEX.md`.
  - F15 Personalized Learning redesign was verified on 2026-11-23 on an isolated database at desktop and 375 px. `npm test` passes 169/169 and the build is clean. See the F15 TRD. It covers:
    - the job-first Estimated ATS match (`ats-v1`)
    - recommendations with fill-in facts
    - learning modules
    - `/practice`
    - Build my résumé with a PDF download
    - Recheck, with before and after
  - F15 7-day Placement Sprint (`/learning`, a Today card on `/home`, and the Day 7 deliverable with an opt-in profile project) was verified on 2026-11-23: `npm test` passes 158/158, the build is clean, and the sprint flow was checked on an isolated database at desktop and 375 px. See the F15 TRD.
  - F11 Proctored Mode (fullscreen ranked attempts at `/dsa/[id]`) was verified on 2026-11-23 in Chrome against an isolated database and a judge stub. On the live site it stays disabled until `JUDGE_URL` and `JUDGE_TOKEN` are set. See the F11 TRD.
  - F16 Messages (direct messages, message requests and team chats) was verified on 2026-11-23: `npm test` passes 133/133 (142/142 after Proctored Mode), the build is clean, and a signed-in check passed on an isolated test database at desktop and mobile widths. See its TRD.
- **Last verified (2026-11-21)**:
  - `npm test` passes 103/103.
  - Production build: security headers including CSP are on, `/api/health` reports database true, a11y audit shows 0 violations on public and auth pages, and 101 live indexes are verified.
  - Landing LCP is 0.6 s warm, and CLS is 0.
- **Blockers / needs owner**:
  - `SMTP_URL` and `EMAIL_FROM`: needed for student sign-up, so every multi-student flow is untested live.
  - `STORAGE_*`: uploads.
  - `JUDGE_URL` and `JUDGE_TOKEN`: an isolated runner for DSA **Submit** (ranked verdicts). Java/Python Local practice runs in the browser without it (F11, verified 2026-11-22).
  - A signed-in session in the browser pane, for the visual checks of F02–F13.
- **Next action**: once SMTP is set, run the live end-to-end checks:
  1. Register a student and approve the college.
  2. Organizer → hackathon → team → judge → results.
  3. Quiz and DSA points → rankings → monthly reward.
  4. Two real students message each other: a request, accept, then a team chat (F16).
  5. Do the signed-in visual pass at 1280 and 375 px.
  - Then commit, since nothing is committed yet.
