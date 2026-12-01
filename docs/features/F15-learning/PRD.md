# F15 Personalized Learning + sidebar order — PRD

## Sidebar (student shell, desktop and mobile)
The order must be exactly:
1. Home Feed
2. Rankings
3. Daily Quizzes
4. Personalized Learning
5. Hackathons
6. Explore
7. Find a Team
8. Events
9. Company DSA
10. Rewards

- **Daily Quizzes** keeps `/quizzes`, and weekly quizzes stay on the same hub.
- **Explore** reuses `/students` (Explore students) and adds discovery links to Hackathons, Events and Find a Team.

## Personalized Learning (`/learning`)
1. **Setup:**
   - The student uploads a PDF or DOCX résumé (≤ 5 MB), or picks one they uploaded before. The chosen file is shown and can be replaced.
   - They choose **Job / Internship** and a **target role** (required), and can paste a job description.
   - **Requirements source:** the job description if one is pasted. Otherwise the app's **role template** for that role and opportunity type, and the page shows which template was used. A role with no template requires a job description.
   - **Analyze Resume** has upload → processing → done → retry states. An unreadable file gets a clear "how to fix" message, and the form is kept on recoverable failures.
2. **Report:**
   - The role requirements, with **required / preferred** marked where the source supports it.
   - Each skill is **Evidenced**, **Needs Stronger Evidence** or **Not Found in Résumé**:
     - Evidenced shows a short résumé excerpt.
     - Gaps show the requirement behind them.
   - Counts by status. Required skills come first.
   - "I already know this" switches that skill to a **document it** focus, while practice stays available.
   - **Résumé edit suggestions by section**, grounded in the student's own lines. For example, an "API" project line without endpoints, authentication or tests gets a suggestion to add them.
   - Reports are saved per student and target role, and can be reopened, rerun (new résumé or job description) and deleted.
3. **Practice:**
   - Every gap becomes a track with the skill, why it matters for the role, and **Start practice**.
   - **Matching:** published Quiz Hub quizzes and Company DSA problems, by normalized skill against topic, tags and title. Concept quizzes cover knowledge gaps; DSA problems cover algorithm and data-structure skills.
   - **Difficulty:** easier items come first for Not Found skills.
   - **Progress per skill** comes from existing attempt records: quiz submissions and DSA submissions or acceptances. It also shows what to practise next.
   - With no matching published content, the track shows an honest "No practice published for this skill yet".
   - Question generation isn't configured, so no generated questions are offered. Ranking rules are unchanged.

## Rules
- Owner-only for résumés, reports and deletion. Another student gets 404.
- File type is checked by **content** (magic bytes), and size on the server.
- Résumé files are **not retained**: only the extracted text is stored, server-side and owner-only. Résumé text never goes to logs or browser storage.
- Clicking twice can't create two analyses (idempotency key plus a unique index).
- With no database configured, the page shows an unavailable state and the APIs return 503. An empty question bank gives empty states.

## Acceptance criteria
- AC1: The sidebar order is exact on desktop and mobile; active states, direct links and keyboard order all work.
- AC2: The full flow works through the UI: upload → role → analyze → report → start a practice item → progress appears.
- AC3: Covered by tests: with and without a job description, an unreadable upload, a skill with no practice, a failed analysis with retry, access to another student's report, and duplicate prevention.


## Update 2026-11-23: 7-day Placement Sprint

**Goal:** a student finds one useful task on their first visit, picks up where they left off, and finishes with work they can show in an interview. This release covers individual sprints only. Peer review and campus sprint groups come later.

### 1. Start a sprint (`/learning`, above the résumé analyzer)
- **Choices:**
  - **Target role:** Java Backend Intern or Python Data Analyst Intern.
  - **Daily time:** 10, 20 or 30 minutes.
- **Optional inputs.** No résumé or job description is needed.
  - If the student picks one of their **completed résumé analyses**, its findings set the skill order: missing first, then weak, with required ahead of preferred. Skills the résumé already proves drop to the end.
  - Without an analysis, the **role template** order is used, and the page says "Based on: role template …".
- **Skill check.**
  - Each skill the résumé doesn't prove (with no analysis, every skill counts as "not checked yet") is shown with **Practise this** (the default) or **I already know this**.
  - "I already know this" turns that day into a **Show it** task: add a link or a short note that demonstrates the skill. It's saved privately.
- **First task.**
  - **Start sprint** creates the plan and opens the first task straight away, aiming for under 60 seconds from landing on the page.
  - Starting again while a sprint is active returns the same sprint.

### 2. Coming back
- **Today card on `/home`** for students with an active sprint: one task, its estimated minutes, why it was picked, and **Continue**.
- **On `/learning`:** the 7-day plan, completed tasks, the next action, and the open task's instructions. Progress is stored on the server, so a returning student lands on the same next action.
- **Task sources, in order:**
  1. A published, currently open Quiz Hub quiz that matches the skill and fits the daily time.
  2. A published Company DSA problem that matches the skill, at a fitting difficulty:
     - 10 min: easy only.
     - 20 min: easy, or medium if the skill is only weak.
     - 30 min: up to medium.
  3. A **curated Campus Pod practice task** for the skill. These are short, written exercises (product content).
  - When no published exercise fits, the task says so ("No published quiz or DSA problem fits SQL in 10 minutes yet…") and uses the curated task.
- **Completing tasks:**
  - **Quiz tasks** complete from the verified quiz attempt.
  - **DSA tasks** complete from a verified accepted judge submission, or from Local practice where all sample tests passed. Local runs are labelled "practised locally — not ranked".
  - **Curated and Show-it tasks** complete when the student marks them done, which is self-reported.
- **Weak results:**
  - A quiz below 60% (or a DSA submission that was judged but not accepted) adds one **follow-up practice task** on the same skill.
  - The follow-up is an easier published item if one exists, otherwise a curated task, and it comes next.
- **Missed days:**
  - Unfinished tasks from earlier days move to today, ahead of today's own tasks, marked "Moved from Day N".
  - Completed tasks never move.
- **Skip for now:** the task moves to the end of the practice list. "We'll bring it back after your other tasks."
- **I need more practice:** an easier practice task on the same skill is added next. Then the current task comes back.
- **Confidence:** after a task, the student can rate the skill (Not yet / Getting there / Confident). This is stored separately from activity and evidence.
- **Next action, by plain rules, shown on the page:**
  1. A follow-up task.
  2. Otherwise the earliest unfinished task (moved tasks first).
  3. Then skipped tasks.
  4. Then the Day 7 deliverable.

### 3. Finish with evidence (Day 7, `/learning/sprint/deliverable`)
Each role has one practical deliverable, with a brief, a checklist, a project link, a short write-up, and a few structured fields.
- **Java Backend Intern:** test a small API endpoint for valid and invalid input.
- **Python Data Analyst Intern:** clean a dataset and explain one finding.

How the evidence is handled:
- **Résumé bullet:** an editable draft built only from what the student submitted, such as the endpoint, the number of tests and the tool. Nothing is invented.
- **Private by default:** evidence is visible only to its owner.
- **Profile:** **Add to my profile** is an explicit, separate choice that adds it as a profile project, and it can be removed again. It's refused while the bullet still has `[bracketed]` gaps.
- **Three separate tracks:** practice activity, self-reported confidence, and submitted evidence.

### 4. Rules
- **Ownership:** sprints and evidence belong to their owner, with a session check on every read and write. Another student's sprint gets 404.
- **Validation:** input is validated with zod.
- **Safe repeats:**
  - One active sprint per student, enforced by a unique index; repeating a start returns that sprint.
  - Completion, skip, more-practice and evidence saves can be repeated without duplicating anything.
- **Scoring:**
  - Progress reuses verified quiz attempts and DSA submissions; the sprint never creates scores.
  - Rankings and rewards keep their existing trusted rules. Local practice and self-reports never count toward them.
- **Outcome records** for the three outcomes: first task completed, a return visit on another day within 7 days of the start, and evidence saved.
  - Each holds only the type, role, day offset and time. There's no résumé text, write-up, link or note.
  - Each is recorded at most once per sprint.
- **No database** → an unavailable state and 503.
- **Private pages** are `noindex`.

### Acceptance
- AC4: Start with and without a résumé analysis; the source is visible, and the first task opens straight away.
- AC5: The Today card shows on `/home`, and a returning student resumes at the same task.
- AC6: Task selection follows the rules above, including the missing-content state with a curated fallback.
- AC7: A missed day moves unfinished work forward and keeps finished work. A weak result adds a follow-up. Skip and "more practice" behave as explained.
- AC8: Evidence saves privately; the bullet draft uses only submitted fields; adding to the profile is an explicit choice.
- AC9: Another student can't read or change a sprint, and repeated starts or completions don't duplicate.


## Redesign 2026-11-23: job-first analysis, ATS match, résumé builder, learning modules, Question Practice

This replaces the analyzer flow at `/learning`; the Placement Sprint stays on the same page. Saved résumés, earlier reports, practice matching and attempt records are reused. Reports made before this redesign still open, labelled "Analyzed before ATS scoring".

### 1. Job first, then résumé (`/learning`)
1. **Target job:** Job or Internship, the target role, and the **job description, which is now required** (at least 40 characters) so the scoring basis is always the student's own job.
2. **Résumé:**
   - Upload a PDF or DOCX, or pick a saved résumé, or replace the selected one.
   - Résumés built in Campus Pod appear as versions ("Built résumé v2").
   - Every analyzed version is kept for comparison.
3. **Review**, then **Analyze résumé:** the page shows the role, the start of the job description, and the chosen résumé before analyzing.
   - Inputs are kept on recoverable failures.
   - Unreadable or scanned files get the "how to fix" message (export a text PDF, or upload a DOCX).

### 2. Report: Estimated ATS match first (`/learning/[id]`)
- **Score.** A score out of 100, labelled **Estimated ATS match**, with this note: "Campus Pod's own estimate of how well this résumé shows this job's requirements. Real applicant tracking systems differ."
- **Breakdown:**

  | Part | Max points |
  |---|---|
  | Required skills evidenced | 40 |
  | Preferred skills evidenced | 15 |
  | Relevant experience and keywords | 25 |
  | Résumé readability | 20 |

  The rules are in the TRD. For the same input and scoring version, the score is always the same.
- **Requirements from the job description:**
  - Each skill is marked **required**, **preferred** or **unclear** (the job description doesn't say).
  - For each skill the report shows the job-description excerpt, the matching résumé evidence, and a status:
    - **Evidenced**: used in a project, experience or achievement.
    - **Weak evidence**: only listed (skills or summary).
    - **Not found in résumé**: "proficiency unknown".
- **Matching rules:**
  - Synonyms and standard abbreviations count as the skill (JS, Postgres, OOP, scikit-learn).
  - Repeating a keyword never raises the score: each requirement counts once.
- **Limitations.** A "What we could and couldn't assess" panel lists:
  - job-description lines with no recognised skill
  - unclear required-or-preferred
  - résumé sections that weren't found
  - missing contact details
  - that proficiency can't be judged from a résumé

### 3. Recommendations
- **Layout:** grouped by résumé section (Summary, Skills, Experience, Projects). Each shows **Current wording**, **Suggested wording** and **Why this helps for this role**, ordered as follows:
  1. Missing required skills.
  2. Weak or unclear evidence.
  3. Keyword placement (a skill used in a project but missing from Skills, or the job's exact term next to a synonym already used).
  4. Measurable results.
  5. Summary.
- **Copy and Apply to draft:** each can be copied, or applied to the résumé draft.
- **Missing facts:** if a suggestion needs a fact the résumé doesn't contain (a tool, metric or outcome), its suggested wording shows a labelled blank. Apply stays disabled until the student fills it in.
- **Nothing invented:** no qualification, experience, project or result is ever made up.
- **Skill gaps:**
  - **I know this skill** opens a short evidence form (where you used it, what you did, tools, outcome, optional link). The result is a truthful bullet the student can apply.
  - **Teach me this skill** opens the learning module.

### 4. Learning modules and Question Practice
- **Modules** (`/learning/modules/[skill]`) contain:
  - what the skill means
  - why the target role needs it (from the job description)
  - a short lesson
  - a worked example
  - a hands-on task
  - a checkpoint (multiple choice, explained after answering)
- **Module progress** is saved per student and skill.
  - A module is complete when its task is done and the checkpoint is passed (at least 2 of 3).
  - Completing it then prompts: "Add evidence from your task", which opens the same truthful evidence form.
  - Modules are Campus Pod's own reviewed lessons, kept as product content. A skill without a module shows "No lesson for this skill yet", plus practice if any exists.
- **Question Practice** (`/practice`, a new sidebar entry after Personalized Learning):
  - A recommended set for the student's current gaps, from their latest report.
  - Skill and difficulty filters, and previous attempts (quiz score, DSA status).
  - Links into the existing quiz (with explanations in its review) and the existing coding workspace.
  - A module's **Practise questions** button opens `/practice?skill=…`.
  - Skills without material show a clear empty state.
- **Unchanged:** quiz attempts, ranked DSA submissions and points rules.
- **Tracked separately:** module completion, practice outcomes (existing attempts) and résumé evidence (`resumeEvidence`).

### 5. Build my résumé, Recheck and Compare
- **Build my résumé** (`/learning/build/[draftId]`):
  - An editable, plain résumé with Contact, Summary, Skills, Education, Experience and Projects.
  - It starts from the analyzed résumé (sections imported from its text for review) or from the profile.
  - Applied suggestions and evidence are listed for review, and each can be undone.
  - Preview, then **Download PDF**, a text-selectable PDF using standard fonts.
- **Saving** creates a new résumé version. **Recheck ATS match** analyzes that version against the same job description, scoring version and role as the baseline.
- **Changing the target job** starts a new, separate baseline. Comparisons never mix jobs.
- **Compare** (`/learning/compare/[id]`):
  - Before, After and the change in points, overall and per part.
  - Requirements that now have evidence, the edits that touched each one, and the gaps that remain.
- **Kept:** the original analysis and both résumé versions.

### 6. Privacy
- Résumés, job descriptions, reports, drafts, evidence, module progress and score histories are owner-only. Another student gets 404.
- Every write is validated with zod; a missing database gives 503 or an unavailable state.
- No résumé, job-description, draft or evidence text appears in logs or analytics.

### Acceptance
- AC10: The full flow works through the UI: select job → upload → score and evidence → apply a recommendation → open a module → its Question Practice set → build and download a PDF → recheck → compare.
- AC11: Tests cover:
  - an unreadable upload
  - ambiguous requirements (unclear)
  - no matching practice
  - repeated keywords (same score)
  - a changed job description (new baseline)
  - duplicate analysis requests
  - unauthorized access
