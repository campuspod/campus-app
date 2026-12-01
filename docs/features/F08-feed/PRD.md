# F08 Home feed, posts, reports — PRD

References:
- S02 Home feed: the composer "Share an achievement…", post cards with Like and Comment, and the Promoted rail (from F03).
- S18 "Needs review": the reported post row.

People, photos and text in the screenshots are layout only.

## Who sees what
- Posts are visible to signed-in members of the **author's college**, plus the author's **connections** (F04).
- Admins can see everything, for moderation.
- The feed never shows posts to signed-out visitors or search engines.

## Scope
1. **Dual-theme Home Feed (`/home`):** Dark and light themes (`THEME_SCRIPT` + `ThemeToggle` in header, synced via `cp-theme`), clean monochrome sidebar navigation (`STUDENT_NAV` order) with bottom `My profile` link, optional `Complete your profile` banner when incomplete (and active sprint card), post composer + feed, and a 3-widget right rail (`College Rankings`, `Upcoming Events`, `Your Learning Activity` — populated solely from real MongoDB queries or honest empty states, plus published paid placements).
2. **Composer** on `/home`: text up to 1000 characters (`Photo`, `Code`, `Achievement`, `Poll`). Photo uploads wait for storage, and the button says so.
2. **Feed:**
   - Posts from my college, my connections and me, newest first.
   - "Load older posts" pages through them with a cursor.
   - Each card shows the author (linked to their profile), program, a relative time, and the text (with links made clickable).
   - Each card has Like (with a count) and Comment (with a count), plus the 2 latest comments and "View all".
   - The ⋯ menu offers Delete for my own posts and Report for anyone else's.
3. **Post page** (`/posts/[id]`): the full post with all comments. You can add a comment and delete your own.
4. **Report:** a reason (Spam, Harassment, Plagiarism, Misinformation, Inappropriate, Other) and an optional note. You can report a post only once.
5. **Admin moderation** (`/admin/moderation`, plus "Needs review" on `/admin`):
   - Reported posts with their report counts and reasons.
   - Actions: **Dismiss** (keep the post, close its reports) or **Remove post** (hidden for everyone, the author sees "Removed by moderators").
   - Both actions are audited.
6. **Rate limits:** 10 posts per hour, 60 comments per hour, 20 reports per day, per member.

## Acceptance criteria
- AC1: The visibility rule is enforced on every read and write (like, comment and report all need visibility).
- AC2: Only the author can delete their post. Only the commenter, or the post author, can delete a comment. Only admins moderate.
- AC3: Likes are unique per member per post, and counts stay correct under concurrent toggles.
- AC4: Without a database: unavailable states and 503. No fake posts. Empty feed state.
- AC5: Text is rendered as plain text. Links are auto-linked with `rel="nofollow ugc noopener"`. No HTML injection.
- AC6: Matches S02 at 1280 px, works at 375 px, and is `noindex`.
