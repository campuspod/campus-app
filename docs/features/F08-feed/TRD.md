# F08 — TRD

## Files
- `src/lib/server/posts.js`:
  - `audienceFor(viewer)`, `canSee(viewer, post)`
  - `createPost`, `feed(viewer, before)`, `getPost`
  - `toggleLike`
  - `addComment`, `deleteComment`, `listComments`
  - `deletePost`, `reportPost`
  - `reportQueue`, `moderate`
- APIs:
  - `POST /api/posts`
  - `POST /api/posts/[id]` `{action: like|unlike|comment|deleteComment|delete|report}`
  - `POST /api/admin/reports/[postId]` `{action: dismiss|remove}`
- `src/lib/server/home-rail.js`: real queries for `College Rankings` (live `computeStudentPoints` top 3 across `college`, `region`, `india` scopes), `Upcoming Events` (`status: "published"`, `endsAt > now`, max 2), and `Your Learning Activity` (7-day distinct DSA problems, submitted quizzes, and completed learning modules).
- `src/components/home/HomeRail.jsx` (interactive scope tabs for real rankings + upcoming events + SVG weekly learning progress ring).
- Pages: `/home` (dual-theme feed + rail; center column starts directly with optional sprint/`Complete your profile` banner and `Composer`, with greeting header and 4 quick-action cards removed), `/posts/[id]`, `/admin/moderation`.
- Components: `Composer`, `PostCard`, `PostActions`, `CommentForm`, `ReportDialog`, `LinkifiedText`.

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `posts` | `{authorId, collegeId, text, status: active\|deleted\|removed, likeCount, commentCount, reportCount, createdAt}` | `{collegeId, createdAt:-1}`, `{authorId, createdAt:-1}`, `{status, reportCount}` |
| `postLikes` | `{postId, userId, createdAt}` | `{postId, userId}` unique |
| `postComments` | `{postId, authorId, text, status, createdAt}` | `{postId, createdAt}` |
| `postReports` | `{postId, reporterId, reason, note, status: open\|dismissed\|actioned, createdAt}` | `{postId, reporterId}` unique, `{status, createdAt}` |

## Visibility
`canSee(viewer, post)` is true when the post is active and any of these holds:
- the viewer is an admin
- the viewer is the author
- `post.collegeId === viewer.collegeId` (and the college is set)
- the viewer and author are connected (accepted)

The feed query: `{status: "active", $or: [{collegeId: viewer.collegeId}, {authorId: {$in: [viewer.id, ...connections]}}]}`, sorted `{createdAt: -1, _id: -1}`, with cursor `before = "<iso>_<id>"`.

## Counts
- Like: insert into `postLikes` (a duplicate is a no-op) → `$inc likeCount +1`. Unlike: delete → `$inc −1` only if something was deleted.
- Comments and reports change `commentCount` and `reportCount` the same way.

## Checks
- Vitest:
  - visibility (college, connection, stranger, admin)
  - feed order and cursor
  - like idempotent under concurrency
  - comment and delete permissions
  - delete own post only
  - report once
  - moderation dismiss/remove + audit
  - removed posts hidden
- Manual: guards, build.

## Implementation notes
- Removed and deleted posts are hidden from everyone, including the author. This simplifies the PRD's "Removed by moderators" notice, which isn't shown in v1.
- Hidden or unknown posts return 404 on the page and API alike, so they can't be probed.
- `/posts` joins `PROTECTED_PREFIXES`. Moderation is enabled in the admin nav. `/admin` "Needs review" now combines pending college requests with reported posts.
- The post author can delete comments on their own post. Admins can delete any comment.
- Text is rendered as React text. `LinkifiedText` only wraps `http(s)` URLs, with `rel="nofollow ugc noopener noreferrer"`.
- The S05 profile "Posts" tab is still deferred. It needs the same visibility filter per author.

## Verification results (2026-11-21)
- Automated ✅ `npm test`: 70/70. The new `tests/posts.test.js` (replica set) covers:
  - visibility: author, classmate, connection and admin see the post; a stranger doesn't and can't like, comment or report it
  - newest-first cursor paging
  - **6 concurrent likes → count 1; 6 concurrent unlikes → 0**
  - comment delete (own comment, the post author's thread, a stranger → 403) and post delete (author only)
  - reporting once, not your own post, unknown reason rejected
  - moderation dismiss/remove with an audit entry, a repeat → 409, removed posts hidden
- Production build against the live database ✅:
  - `/home`, `/posts/[id]` and `/admin/moderation` redirect to login when signed out.
  - The post, like and moderation APIs return 401 without a session, 403 cross-origin, and 400 for an unknown report reason.
  - `robots.txt` disallows `/posts`.
- **Pending**: the signed-in visual check at 1280 and 375 px, and multi-account checks, which need SMTP for student accounts.

## Update (2026-11-21): post types
- The composer has a type picker: **Code**, **Achievement** and **Poll** work. **Photo** is shown but disabled until `STORAGE_*` is configured. The server rejects `kind: "photo"`, so it can't be faked.
- `posts.kind` is one of `text|code|achievement|poll`, with:
  - `code {language, source ≤ 5000, indentation kept}`
  - `achievement {title, link?}`
  - `poll {options[{id:o0..o3, text, votes}], total}`
- `pollVotes {postId, userId, optionId}` has a unique index on `{postId, userId}`. Votes need post visibility. Counts are `$inc`'d after the unique insert, so concurrent votes stay exact (tested). Results show after voting, or to the author.
- Code renders as a dark monospace block with a language label. Achievements render as a trophy card. Poll questions render as a bold question.
- Tests: `tests/post-types.test.js` (107/107 total).

## Verification results (2026-11-30): dual-theme Home Feed & top-section removal
- Automated (`npx vitest run --maxWorkers=2`): 22/22 test files passed, 169/169 tests passed (`tests/nav.test.js`, `tests/posts.test.js`, `tests/post-types.test.js`, `tests/rankings.test.js`, `tests/events.test.js`, `tests/learning.test.js`, etc.; running default unbounded concurrency earlier hit 10s `MongoMemoryServer` startup timeouts on 19 DB suites, so `--maxWorkers=2` was used after final edits).
- Production build (`npm run build`): compiled cleanly (`81/81` static pages generated).
- Accessibility (`node scripts/a11y-audit.mjs http://localhost:3000`): 7 public/auth routes audited (`/`, `/explore`, `/login`, `/register`, `/forgot-password`, `/setup/owner`, `/this-page-does-not-exist`) — 0 violations reported.
- Signed-in Playwright visual & console check (`verify_home.py` via `/login` -> `/home`):
  - `Console errors: []` after moving `THEME_SCRIPT` into root `src/app/layout.js` `<head>`.
  - `Home mobile 375 overflow: False` at `375×812` with clean wrapped composer placeholder.
  - Visual review of `1440×860` Dark, `1440×860` Light, and `375×812` Dark screenshots confirmed removal of the greeting header and 4 quick-action shortcut tiles (`Complete your profile` banner aligns directly with the top of `College Rankings`), preserved thin monochrome icons, live `ThemeToggle`, and real empty states when no seeded feed/ranking/event records exist.
