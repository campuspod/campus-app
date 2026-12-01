# F06 Teams: discover, create, team profile, join requests — PRD

References:
- S09: Find a team (Discover / My teams / My requests).
- S10: Create team, with a listing preview.
- S11: Team profile.

Team names, people, art and numbers are layout only.

## Users
Signed-in members (students). Teams are visible to signed-in members only. They're never public or indexed.

## Scope
1. **Create team** (`/teams/new`):
   - Required: name, type (Startup / Side project / Hackathon), "What are you building?", work mode (Remote / Hybrid / On-site), time commitment, and status (Actively looking / Not recruiting).
   - **Open roles:** 1–5. Each has a role title, skill tags (1–8), openings (1–10) and an optional contribution note.
   - A live listing preview sits beside the form.
   - The creator becomes the **team lead**. The lead must have a saved profile.
   - Leads can later edit the team at `/teams/[id]/edit` and add About text there.
2. **Find a team** (`/teams`):
   - **Discover:** recruiting teams with at least one open seat. Search across names, roles and skills, with filters for team type, skill and work mode.
   - **My teams:** teams I lead or belong to. Teams I lead show a pending-request count.
   - **My requests:** my join requests and their status. Pending ones can be withdrawn.
3. **Team profile** (`/teams/[id]`):
   - Hero: type, name, summary, work mode, commitment.
   - About the project.
   - Open roles: skills, openings, contribution, and **Request to join** with the role and an optional message.
   - Team members: role, a lead badge, and View profile.
   - **The lead manages the team:**
     - accept or decline pending requests
     - remove members
     - edit the team
     - close it (closed teams stop showing in Discover and accept nothing)
   - **Members** can leave. The lead can't leave while others are on the team.
4. **Art:** a generic illustration per team type, not per team. No uploads.

## Rules
- **Who can request:** a member with a saved profile who isn't already on the team, has no pending request to it, and isn't asking for a full role. Up to 20 pending requests per person.
- **Accepting:** fills one opening of that role atomically. Two leads (or one double click) can't over-fill a role. The team is capped at 12 people.
- **Who can act:** only the lead manages the team. Members can only leave. A requester can only withdraw their own pending request.

## Acceptance criteria
- AC1: Every page and API needs a session. Lead-only actions → 403 for anyone else.
- AC2: Without a database: unavailable state and 503.
- AC3: Validated with zod: lengths, list sizes, enums.
- AC4: Concurrency: one pending request per person per team, and accepted requests never exceed openings (tested).
- AC5: Empty and no-match states. No placeholder teams.
- AC6: Layout matches S09–S11 at 1280 px and works at 375 px. All pages `noindex`.
