# F21 Audit-log viewer and feature flags: PRD

Two admin tools:
- a **read-only view of the audit log**, which has been written since F02 but never shown;
- **feature flags**, which let the owner turn student sections off and on without a deploy.

## 1. Audit log: `/admin/audit`
- Admin only. Anyone else gets a 404, like the rest of `/admin`.
- Newest first, 50 per page, with **Older entries →** paging.
- Each row shows:
  - when it happened
  - who did it: name and email, or "System / CLI" when there's no account
  - the action, e.g. `college.approve`, `post.remove`, `opportunity.publish`, `feature.disable`
  - the target (type and id)
  - its details (key: value, shortened)
- **Filter by action**: a list of the actions that exist in the log.
- **Read-only.** Nothing on this page can change or delete entries. No API writes to `auditLog` except the actions themselves.
- States: empty ("No audit entries yet"), no match, unavailable, error.

## 2. Feature flags: `/admin/features`
- Admin only. Every change is audited as `feature.enable` or `feature.disable`.
- **Sections that can be turned off.** Each one is **on by default**, so today's behaviour is unchanged.

| Flag | Student pages | Student APIs |
|---|---|---|
| Hackathons | `/hackathons…` | `/api/hackathons/*` |
| Teams | `/teams…` | `/api/teams*` |
| Events | `/events…` | `/api/events/*` |
| Messages | `/messages` | `/api/messages` |
| Daily Quizzes | `/quizzes…` | `/api/quizzes/*` |
| Company DSA | `/dsa…` | `/api/dsa/*` |
| Personalized Learning (with Question Practice) | `/learning…`, `/practice` | `/api/learning/*` |
| Rankings | `/rankings` | — |
| Rewards | `/rewards` | — |
| Opportunities | `/opportunities…` | — |

- **When a section is off:**
  - Its sidebar item disappears.
  - Its pages show "**This section is turned off right now.** The Campus Pod team has paused it. Your data is kept." with a link back to Home.
  - Its student APIs answer **503** `feature_disabled`. Nothing is written.
  - **No data is deleted or changed.** Turning the section back on restores everything as it was.
- **Not affected:** admin pages, organizer and judge dashboards, faculty pages, the home feed, profile, notifications and account.
- Each toggle shows its current state, who changed it last and when. Changes take effect on the next page load.
- If two admins change the same flag at once, the second one gets "Someone else changed this… reload" (versioned).

## Out of scope
- Per-college or per-user flags, percentage rollouts.
- Exporting the audit log, or retention rules.
- Hiding home-page cards that link to a turned-off section. Those links lead to the "turned off" state.
