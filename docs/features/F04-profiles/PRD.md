# F04 Student app shell, profile setup, profile, connections — PRD

References:
- S02: the app shell (top bar with search, bell and avatar, plus the left section nav).
- S04: Set up your profile.
- S05: the student profile.

Names, photos, colleges and counts in the screenshots are layout only.

## Users
Signed-in users: students, and admins viewing as members. Profiles are **never public**. They're only visible to signed-in members, and they're never indexed.

## Scope
1. **App shell** for every signed-in student page.
   - **Top bar:** brand, student search, a notifications bell (disabled until F09), and an avatar menu with My profile, Edit profile, Connections, Admin (admins only) and Sign out.
   - **Left nav:** Home feed, Hackathons, Events, Find a team, Quizzes, Company DSA, Rankings, Rewards. Sections not built yet show "Later" and can't be clicked.
   - **On phones:** a compact top bar, with the nav as a horizontally scrolling tab row.
2. **Profile setup** (`/profile/setup`, also used to edit):
   - Full name.
   - College, locked and marked "Verified at registration".
   - Program, graduation year, city and About.
   - GitHub and LinkedIn URLs, checked against the right hosts.
   - Skills as chips, up to 20.
   - Portfolio:
     - achievements (title)
     - projects (title, link, short description)
     - certificates (name, issuer)
     - up to 10 of each
   - **Uploads** (photo, resume, achievement proof, project and certificate files) only work when file storage is configured. Until then the controls say plainly that uploads aren't available and are disabled. The avatar falls back to initials.
   - **Save & continue** goes to the profile. New students land on setup straight after registration. `/home` shows a "Finish your profile" prompt until a profile is saved.
3. **Profile** (`/profile/[id]`; `/profile` goes to your own):
   - Header: banner, avatar, name, program and graduation year, the verified college, the city, and the mutual connection count.
   - The Connect button and its state.
   - Tabs: Overview, Projects, Achievements, Certificates. Posts arrives with F08.
   - Overview: Featured projects (first 2), Achievements, About, Skills, Links.
   - Email and mobile number are never shown.
4. **Connections:**
   - Send a request; the other person accepts or declines. You can withdraw a pending request or remove a connection.
   - `/connections` lists incoming requests, sent requests and connections.
   - One relationship per pair. Two people sending each other requests at the same time can't create duplicates. A request to yourself is refused.
5. **Student search** (`/search?q=`): matches name or skill and returns signed-in members only, at most 20 results.

## Acceptance criteria
- AC1: Every page here needs a session (307 to login), and every API needs one (401). Only the owner can write a profile.
- AC2: Without a database: unavailable states and 503. Without storage: uploads are clearly disabled and nothing pretends to upload.
- AC3: Input is validated with zod: lengths, list sizes, URL hosts (`github.com`, `linkedin.com`), https only.
- AC4: Connection rules are enforced server-side and are safe under concurrency (a unique pair key).
- AC5: Profile pages are `noindex`. Profile data is never in the sitemap and never exposed to signed-out visitors.
- AC6: The layout matches S04 and S05 at 1280 px and is usable at 375 px.
