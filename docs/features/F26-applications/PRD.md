# F26 — Eligibility and application tracking (PodMatch)

Source: MVP Kit v1.1. This covers:
- module **PodMatch**
- screen **U10**
- backlog items **CP-014** (explicit eligibility) and **CP-015** (application flow)
- acceptance rows **AC-16** (unknown eligibility stays unknown) and **AC-17**, the student part: students can't set "verified"

It extends F20 Opportunities.

## Problem
Students apply blindly. They can't see whether they meet a posting's stated criteria, and they lose track of where each application stands.

## What changes
1. **Admins: structured eligibility (optional).** When an admin posts an opportunity, they can add explicit rules, copied from the official posting:
   - minimum CGPA (0–10)
   - eligible batches (graduation years)
   - eligible branches, chosen from a fixed list
   - maximum active backlogs

   The free-text "Eligibility" field stays. Nothing is inferred from the organisation's name or from old posts.
2. **Students: "Your eligibility details" (self-reported, editable).** The fields are CGPA, batch (graduation year), branch and active backlogs. Every field can be left blank, so a student never has to share them.
3. **Eligibility on every posting.** Each posting shows one of four states, with a reason for each rule:
   - **Eligible:** every stated rule is met.
   - **Not eligible:** a known value fails a stated rule. The page names that rule and points to the official source.
   - **Unknown:** a rule needs a value the student hasn't given. It stays unknown and is never guessed.
   - **No structured criteria:** the posting has no structured rules. The student should read the posting's own eligibility text.

   This is guidance for the student only. Campus Pod never blocks applying, and never shares the result with anyone.
4. **Skills the posting mentions.** The posting text is matched against the skill taxonomy. Each skill shows the student's F23 status, with a "Practise" link. This ranks preparation; it doesn't predict hiring.
5. **Track this application.** The stages are Interested → Applied → Online test → Interview → Offer → Accepted, plus Rejected and Withdrawn at any point.
   - Moving to the next stage is one click.
   - Skipping stages, going back, or changing after a final stage needs a short reason.
   - Every change is kept as history and is never edited.
   - Status is labelled **"Self-reported"**. Only a placement officer can mark an application verified (F28). Any later change by the student sets it back to self-reported.
   - "Offer" and "Accepted" are separate stages.
6. **My applications.** A list on `/opportunities` with each application's stage, verification label and last update.

## Rules
- Applying always happens on the organisation's own site. There is no auto-apply.
- A student sees and edits only their own details and applications.
- An opportunity can be tracked only if the student is allowed to see it. Closed postings can still be tracked.
- Never disclose other students' applications.

## Out of scope
- TPO verification (F28)
- CSV import of drives (F28)
- reminders
