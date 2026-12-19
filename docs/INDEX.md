# Campus Pod work index

Name and visible wordmark: **Campus Pod** (owner decision 2026-11-21; replaces the references' "Student Space"). One CMS brand setting `brand.wordmark` changes it everywhere.
Shared decisions: [architecture](ARCHITECTURE.md) · [design tokens](DESIGN.md) · [state](STATE.md)

## Reference screens (filenames in repo root, `WhatsApp Image 2026-11-21 at …`)

| Ref | File suffix | Screen |
|---|---|---|
| S01 | `1.10.43 PM.jpeg` | Landing |
| S02 | `1.10.43 PM (1).jpeg` | Home feed |
| S03 | `1.10.43 PM (2).jpeg` | Log in / Create account / College not listed |
| S04 | `1.10.44 PM.jpeg` | Set up your profile |
| S05 | `1.10.44 PM (1).jpeg` | Student profile |
| S06 | `1.10.44 PM (2).jpeg` | Hackathons · Discover |
| S07 | `1.10.45 PM.jpeg` | Hackathons · My Hackathon |
| S08 | `1.10.45 PM (1).jpeg` | Events · Discover |
| S09 | `1.10.45 PM (2).jpeg` | Find a team · Discover |
| S10 | `1.10.46 PM.jpeg` | Create team |
| S11 | `1.10.46 PM (1).jpeg` | Team profile |
| S12 | `1.10.46 PM (2).jpeg` | Company DSA practice |
| S13 | `1.10.47 PM.jpeg` | Notifications & settings |
| S14 | `1.10.47 PM (1).jpeg` | Quiz hub |
| S15 | `1.10.47 PM (2).jpeg` | Rankings |
| S16 | `1.10.48 PM.jpeg` | Rewards |
| S17 | `1.10.48 PM (1).jpeg` | Organizer dashboard |
| S18 | `1.10.48 PM (2).jpeg` | Admin dashboard |
| S19 | `1.10.49 PM.jpeg` | Judge dashboard |
| S20 | `1.10.49 PM (1).jpeg` | College (faculty) dashboard |

People, names, scores and dates in the screenshots are layout only — never import them.

## Work items

| ID | Title | Status | Depends | Refs | PRD | TRD |
|---|---|---|---|---|---|---|
| F00 | Foundation: tokens, landing, auth screens, shell, states | Done | — | S01 S03 | [PRD](features/F00-foundation/PRD.md) | [TRD](features/F00-foundation/TRD.md) |
| F01 | Data + auth boundary, registration, login, recovery, owner bootstrap | Built; DB live, SMTP pending | F00 | S03 | [PRD](features/F01-auth-data/PRD.md) | [TRD](features/F01-auth-data/TRD.md) |
| F02 | College requests and domain approvals (admin) | Built (signed-in visual check pending) | F01 | S03 S18 | [PRD](features/F02-college-approvals/PRD.md) | [TRD](features/F02-college-approvals/TRD.md) |
| F03 | CMS: brand, landing sections, announcements, placements | Built (signed-in visual check pending) | F01 | S01 S02 S18 | [PRD](features/F03-cms/PRD.md) | [TRD](features/F03-cms/TRD.md) |
| F04 | App shell, profile setup, student profile, connections | Built (signed-in visual check pending; uploads need storage) | F01 | S02 S04 S05 | [PRD](features/F04-profiles/PRD.md) | [TRD](features/F04-profiles/TRD.md) |
| F05 | Hackathon journey: organizer, registration, submit, judge, publish | Built (signed-in visual check pending) | F04 F06 | S06 S07 S17 S19 | [PRD](features/F05-hackathons/PRD.md) | [TRD](features/F05-hackathons/TRD.md) |
| F06 | Teams: discover, create, profile, requests | Built (signed-in visual check pending) | F04 | S09 S10 S11 | [PRD](features/F06-teams/PRD.md) | [TRD](features/F06-teams/TRD.md) |
| F07 | Events: discover, register, My events | Built (signed-in visual check pending) | F04 | S08 | [PRD](features/F07-events/PRD.md) | [TRD](features/F07-events/TRD.md) |
| F08 | Home feed, posts, reports, promotions | Built (signed-in visual check pending) | F03 F04 | S02 | [PRD](features/F08-feed/PRD.md) | [TRD](features/F08-feed/TRD.md) |
| F09 | Notifications and settings | Built (signed-in visual check pending) | F04 | S13 | [PRD](features/F09-notifications/PRD.md) | [TRD](features/F09-notifications/TRD.md) |
| F10 | Quiz hub | Built (signed-in visual check pending) | F03 | S14 | [PRD](features/F10-quizzes/PRD.md) | [TRD](features/F10-quizzes/TRD.md) |
| F11 | Company DSA + judge boundary + in-browser Java/Python IDE (Local practice) + 150 company-tagged problems + Proctored Mode | Built (live judge pending) | F03 | S12 | [PRD](features/F11-dsa/PRD.md) | [TRD](features/F11-dsa/TRD.md) |
| F12 | Rankings and monthly rewards | Built (signed-in visual check pending) | F10 F11 | S15 S16 | [PRD](features/F12-rankings/PRD.md) | [TRD](features/F12-rankings/TRD.md) |
| F13 | College dashboard (faculty) | Built (signed-in visual check pending) | F12 | S20 | [PRD](features/F13-college/PRD.md) | [TRD](features/F13-college/TRD.md) |
| F14 | Performance and launch checks | Done (Lighthouse CLI + signed-in audits pending) | all | — | [PRD](features/F14-launch/PRD.md) | [TRD](features/F14-launch/TRD.md) |
| F15 | Sidebar order + Personalized Learning (job-first ATS match → recommendations → modules → Question Practice → résumé builder → recheck) + 7-day Placement Sprint | Built | F04 F10 F11 | — | [PRD](features/F15-learning/PRD.md) | [TRD](features/F15-learning/TRD.md) |
| F16 | Messages: direct messages, message requests, team chats | Built (live multi-student check pending SMTP) | F04 F06 F09 | — | [PRD](features/F16-messages/PRD.md) | [TRD](features/F16-messages/TRD.md) |
| F18 | Image uploads (Cloudinary): profile photo + photo posts | Built (live upload check pending) | F04 F08 | S02 S04 | [PRD](features/F18-uploads/PRD.md) | [TRD](features/F18-uploads/TRD.md) |
| F21 | Admin audit-log viewer (`/admin/audit`) + feature flags for 10 student sections (`/admin/features`) | Built (verified on isolated DB) | F02–F20 | S18 | [PRD](features/F21-audit-flags/PRD.md) | [TRD](features/F21-audit-flags/TRD.md) |
| F20 | Opportunities: admin-posted real internships/jobs/programs with official source links; student board + detail | Built (verified on isolated DB) | F03 F04 | — | [PRD](features/F20-opportunities/PRD.md) | [TRD](features/F20-opportunities/TRD.md) |
| F23 | My Skills (PodBrain, MVP Kit slice 1): evidence-based skill mastery (BKT) from quiz/DSA/checkpoint records, readiness coverage, `skills` flag | Built (unit + isolated-DB tests; E2E on hold per owner) | F10 F11 F15 F21 | — | [PRD](features/F23-skill-mastery/PRD.md) | [TRD](features/F23-skill-mastery/TRD.md) |
| F24 | Revision (PodRecall): due-review queue, quiz recall without the answer, 1/3/7/14/30-day intervals, `revision` flag | Built (unit + isolated-DB tests; E2E on hold per owner) | F23 | — | [PRD](features/F24-revision/PRD.md) | [TRD](features/F24-revision/TRD.md) |
| F25 | Study Plan (PodPlan): plan setup with explicit consent, deterministic daily plan within minutes, replan versions, missed-day carry-over, deadline check, `plan` flag | Built (unit + isolated-DB tests; E2E on hold per owner) | F23 F24 | — | [PRD](features/F25-study-plan/PRD.md) | [TRD](features/F25-study-plan/TRD.md) |
| F26 | Opportunities: explicit eligibility rules + self-reported details (eligible/ineligible/unknown/none), application stage tracking with history | Built (unit + isolated-DB tests; E2E on hold per owner) | F20 F23 | — | [PRD](features/F26-applications/PRD.md) | [TRD](features/F26-applications/TRD.md) |
| F27 | Interview Practice (PodInterview): admin-authored questions, text answers, key points after submit, anchored self-rubric, `interview` flag; AI feedback visibly off | Built (unit + isolated-DB tests; E2E on hold per owner) | F03 F23 | — | [PRD](features/F27-interview/PRD.md) | [TRD](features/F27-interview/TRD.md) |
| F28 | Placement office (faculty): CSV drives import with preview, suppressed cohort funnel, deadlines, application verification | Built (unit + isolated-DB tests; E2E on hold per owner) | F13 F26 | — | [PRD](features/F28-placement-office/PRD.md) | [TRD](features/F28-placement-office/TRD.md) |
| F29 | Your data: export, learning-data deletion, account-deletion request (recent sign-in), admin privacy queue | Built (unit + isolated-DB tests; E2E on hold per owner) | F04 | — | [PRD](features/F29-privacy/PRD.md) | [TRD](features/F29-privacy/TRD.md) |
| F30 | One-time invites (`npm run user:invite`): the invited person sets their own password; student account, email verified by the link | Built (unit tests; live invites issued 2026-12-01) | F01 | — | [PRD](features/F30-user-invites/PRD.md) | [TRD](features/F30-user-invites/TRD.md) |
| F31 | Public `/community` page (verified colleges, where the community happens, guidelines), `/terms`, `/privacy`; footer/nav links; register agreement line | Built (E2E) | F00 F02 | — | [PRD](features/F31-community-legal/PRD.md) | [TRD](features/F31-community-legal/TRD.md) |
| F32 | Dark theme on every page: theme-aware tokens (`--t-*`), all member pages themed, admin/faculty/organizer/judge shell + switch, `/explore`, public footer | Built (theme audit, E2E) | F17 | — | [DESIGN](DESIGN.md) | [E2E report](testing/E2E_REPORT.md) |
| F33 | Admin staff profile in the admin console (`/admin/profile`: name, photo, designation, bio, LinkedIn), admins kept out of student profile setup, Admin badge on posts/comments/profile | Built (unit tests) | F04 F08 | — | [PRD](features/F33-admin-profile-badge/PRD.md) | [TRD](features/F33-admin-profile-badge/TRD.md) |
| F36 | Search and answer-engine visibility: per-page share tags, structured data, `/faq`, `/llms.txt`, official profile links, honest sitemap dates | Built (unit tests, local Lighthouse; not deployed) | F14 F31 | — | [PRD](features/F36-search-answer-visibility/PRD.md) | [TRD](features/F36-search-answer-visibility/TRD.md) |
| F17 | Light/dark redesign of Learning, Practice, Hackathons, Explore, Teams, Messages, Events, Company DSA, Rewards (Quiz Hub style) | Built (signed-in visual check pending) | F04–F16 | — | [PRD](features/F17-themed-redesign/PRD.md) | [TRD](features/F17-themed-redesign/TRD.md) |
