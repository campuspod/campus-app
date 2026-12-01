# F31 — Public Community page, Terms and Privacy

## Owner requests (2026-12-01)
- "Home page and community page should be different." The header's **Community** link only jumped to a section of the landing page.
- "Terms and conditions and the privacy policy also need to be built."

## Pages
1. **`/community`** is a public page of its own.
   - **Who is here:** students from verified colleges.
   - **Colleges on Campus Pod:** the real list of approved colleges, with names and a count, from the database. When no college is approved yet, the page says so plainly. No numbers are invented.
   - **Where the community happens:** the feed, Find a Team, hackathons, events, messages and rankings. Each item has a sentence and a link. The member pages ask the visitor to sign in.
   - **Community guidelines:** be respectful, keep it relevant, use your own work and be honest in quizzes and DSA, no spam or harassment, report problems, and moderation consequences.
   - A **"Join Campus Pod"** call to action.
2. **`/terms`** (Terms of Use) covers:
   - eligibility (college students and staff)
   - accounts
   - acceptable use (it links to the guidelines)
   - user content and licence
   - academic honesty
   - opportunities: listings link to official sources, and Campus Pod is not the employer and doesn't guarantee jobs
   - learning signals aren't hiring predictions
   - availability and changes
   - suspension and deletion
   - limitation of liability
   - governing law (India)
   - contact
3. **`/privacy`** (Privacy Policy) describes what Campus Pod **actually** does:
   - **Data we collect:**
     - account details
     - profile
     - college
     - posts and messages
     - activity (quizzes, DSA, learning, revision, plan, applications, interview practice)
     - optional self-reported eligibility details
   - **Why we use it**
   - **Who can see it:**
     - other members see the profile and posts
     - the student's college placement office sees only counts below suppression thresholds, and individual application stages only when the student asks for verification
     - admins for moderation
   - **Processors:** database hosting, image hosting (Cloudinary), email delivery and the code runner when configured. There is no advertising and no sale of data.
   - **Cookies:** the sign-in session and the theme choice only.
   - **Retention, security and your rights:** self-serve export and deletion at **Settings › Your data**, plus account-deletion requests. These follow India's DPDP Act. The page also covers children, changes and contact.
   - **Contact:** the address comes from the `CONTACT_EMAIL` environment variable. If it isn't set, the page tells signed-in users to use **Settings › Your data**. It never shows a made-up address.

4. **`/about`** is a page of its own; the owner asked on 2026-12-01 for About to be separate.
   - **Problem:** why Campus Pod exists.
   - **What it does:** the community, hackathons and events, adaptive learning, and placement preparation.
   - **Principles:**
     - real data only
     - verified colleges and sources
     - learning signals rather than labels
     - your data stays yours
   - **For colleges.**
   - **Call to action.**

   Founder names aren't shown; publishing them is the owner's choice.

## Navigation
- The header's **Community** link goes to `/community`, and that page gets a theme switch.
- The public and landing footers link to Community, Terms and Privacy.
- Registration shows: "By creating an account you agree to the Terms and Privacy Policy."

## Rules
- All three pages export metadata with a title, description and canonical URL, and are listed in `sitemap.js`.
- They follow light and dark themes.
- The legal text is a working version written from the app's real behaviour. **Legal review by the owner's counsel is recommended** before launch, especially under the DPDP Act.
