# F20 Opportunities: PRD

A board of **real** internships, jobs, fellowships, scholarships and programs for students. Admins post them, and every posting cites its official source. Students browse them, filter, and apply on the organisation's own site.

## Rules
- **Real postings only** (CLAUDE.md: never fabricate data).
  - Each posting needs an **official source link**: the organisation's careers page, or its official announcement.
  - The source link is shown to students as "Source".
  - Nothing is seeded or imported. Admins add postings one by one.
- **Admin-only authoring in v1.** Postings use the same lifecycle as announcements and placements:
  - draft → publish → unpublish (to edit) → archive
  - versioned, with every transition audited
  - organizers can't post; that can be considered later
- **Applying happens off-platform.** "Apply" opens the posting's `https://` apply link in a new tab. Campus Pod doesn't collect applications, résumés or personal data for third parties.

## Admin: `/admin/opportunities`
- Tabs: Drafts, Published, Archived, with counts. Create and edit use the shared item form.
- Fields:
  - **Title** (3–120)
  - **Organisation** (2–80)
  - **Type**: Internship, Job, Fellowship, Scholarship, Program
  - **Work mode**: Remote, On-site, Hybrid
  - **Location** (2–80)
  - **Stipend / salary** (optional, ≤ 80, free text such as "₹25,000/month")
  - **Eligibility** (optional, ≤ 600)
  - **Description** (20–3,000)
  - **Apply link** (required, `https://`)
  - **Official source** (required, `https://`)
  - **Audience**: everyone, or one approved college
  - **Visible from**
  - **Apply by** (required, after "Visible from")
- A posting whose apply-by date has passed can't be published. Published postings show Scheduled, Live or Ended.

## Students: `/opportunities` (sidebar item "Opportunities", added after Rewards)
- Lists postings that are published, for everyone or the student's college, already visible, and not past their apply-by date. Sorted by soonest deadline.
- Search by title or organisation, plus Type and Work mode filters, using the same filter row as Events.
- **Card**: type, title, organisation, location · mode, stipend if given, "Apply by {date}". "Closing soon" shows when fewer than 3 days are left.
- **States**:
  - empty: "No open opportunities yet"
  - no match: "Clear filters"
  - unavailable (database)
  - error
- **Detail `/opportunities/[id]`**:
  - description, eligibility, facts (organisation, location/mode, stipend, apply-by)
  - **Apply on {organisation}'s site ↗** and **Source ↗**
  - After the deadline: "Applications closed", with no Apply button
  - Not visible to this student (draft, archived, another college, not yet visible) → 404
- Pages are member-only and `noindex` (added to the protected prefixes and `robots.txt`).

## Out of scope (v1)
- Saving or bookmarking.
- Application tracking.
- Notifications when a posting is published.
- Eligibility matching against the profile.
- Organizer or company self-posting.
- Imports from job boards.
