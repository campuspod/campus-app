# F15 — TRD

## Files
- `src/components/app/AppNav.jsx`: the new order.
- `src/lib/shared/skills.js`: the skill taxonomy (key, label, synonyms, kind: knowledge | applied | dsa) and `normalizeSkill`.
- `src/lib/shared/role-templates.js`: role templates per opportunity type (job / internship), with required and preferred skills.
- `src/lib/server/resume-text.js`: `detectType(buffer)` (magic bytes) and `extractText(buffer, type)` using `unpdf` and `mammoth`, with a 5 MB limit and a 60k-character cap.
- `src/lib/server/learning.js`:
  - `saveResume`, `listResumes`
  - `analyze` (idempotent)
  - `getAnalysis`, `listAnalyses`, `deleteAnalysis`
  - `setUserKnows`
  - `practiceFor(analysis, user)`
- `src/lib/server/skill-analyzer.js`: the built-in analyzer, with requirements extraction (job description sections or template), evidence classification, and edit suggestions. It's pure and unit-tested.
- APIs:
  - `POST /api/learning/resumes`: multipart upload; same-origin and session checks; content type and size validated server-side.
  - `POST /api/learning/analyses` `{resumeId, opportunity, role, jd, requestId}`
  - `POST /api/learning/analyses/[id]` `{action: knows|delete, skill?, value?}`
- Pages: `(app)/learning/page.js` (setup and history), `(app)/learning/[id]/page.js` (report and practice).

## Data
| Collection | Shape | Indexes |
|---|---|---|
| `resumes` | `{userId, fileName, type: pdf\|docx, size, sha256, text, chars, createdAt}` | `{userId, createdAt:-1}`, `{userId, sha256}` unique |
| `learningAnalyses` | `{userId, requestId, resumeId, target:{opportunity, role, roleKey?, templateKey?, jd?}, source: "job_description"\|"template", status: completed\|failed, error?, requirements[], skills[{key,label,level,status,excerpt,requirement,why,userKnows}], counts, suggestions[{section, line, suggestion, skill?}], createdAt, updatedAt}` | `{userId, requestId}` unique, `{userId, createdAt:-1}` |

- Practice tracks are computed at read time from published content and existing attempts. Nothing is copied.

## Configuration
- `LEARNING_ANALYZER=builtin` is the default and the only supported value; any other value → 503.
- `RESUME_MAX_MB` defaults to 5.
- No storage, AI or extra secrets are needed.
- Quiz and DSA authoring gain optional **skill tags** (comma separated), stored as `tags[]`, to improve matching.

## Checks
- Vitest:
  - analyzer with and without a job description, plus a role with no template
  - extraction of a real PDF and DOCX built in-test; an unreadable file
  - analyses: idempotency, ownership 404, delete, rerun, the "I know this" toggle, a failed analysis then retry
  - practice: matching, no-match, progress
- Browser: sidebar order and active states at 1280 and 375 px.

## Verification (2026-11-22)

**Automated:** `npm test` passes 118/118 across 17 files. `npm run build` is clean.

**Browser E2E**, run against an isolated in-memory MongoDB replica set that was created for the run and discarded afterwards. Fixtures: one test college, two test students, one quiz and one DSA problem. Nothing touched the live database.

| Case | Result |
|---|---|
| Sidebar order at 1280 px and 375 px; active state; direct links; Tab order | ✅ Exact order. On mobile, the strip now scrolls the active item into view (fix below). |
| Upload a PDF résumé | ✅ The file card shows the name, size and characters read, with a Replace button. |
| Backend Developer · Internship, no JD | ✅ The source shows "role template: Backend Developer · Internship". Counts were 2/2/5, required first, with excerpts and résumé edits. |
| Same résumé rerun with a JD | ✅ The source is the JD. Required and preferred were split from its "Nice to have" header, and "Role asks" quotes the JD line. |
| Role with no template and no JD | ✅ The form is blocked with "paste the job description". The role and résumé are kept. |
| Unreadable (image-only) PDF | ✅ 422, with an explanation about exporting a text-based PDF or DOCX. The previous résumé stays selected. |
| Renamed non-PDF | ✅ 415. |
| Skill with no matched practice | ✅ "No practice is published for Git yet…" |
| Start the recommended quiz → submit → back to the report | ✅ The track shows "1 of 1 done · All recommended items done", 2/2. |
| "I already know this" | ✅ Persists across a reload. The track switches to "focus on showing it in your résumé". |
| Saved reports | ✅ Both runs are listed in history and can be reopened. |
| Student B opens A's report URL | ✅ 404. B's knows and delete calls on A's analysis also return 404, and B's page shows none of A's data. |
| Server logs | ✅ No résumé text, file names or JD content. |
| Failed analysis → retry | Covered by vitest (analyzer exception → stored `failed` → Try again succeeds). It can't be forced from the UI without fault injection. |

**Fixes made during verification:**
- The mobile nav didn't scroll the active item into view. `AppNav` now scrolls the nearest horizontal scroller, without moving the page.
- The "listed but not shown" résumé edit was labelled Projects when quoting a Skills line. It now uses the excerpt's section.
- JD requirement quotes kept the leading bullet (`- `). It is now stripped.
- Upload errors appeared beside the Analyze button. They now show inside the résumé step.


## Placement Sprint (2026-11-23)

### Files
- `src/lib/shared/sprint-config.js`: product configuration.
  - `SPRINT_ROLES`: the two roles, each with its skill list, template link and deliverable.
  - `CURATED_TASKS`: short exercises per skill, plus a generic fallback.
  - The `DELIVERABLES` briefs and checklists, and `bulletDraft(roleKey, fields)`.
- `src/lib/server/sprints.js`:
  - Setup and planning: `sprintSetupData`, `startSprint`, `planSprint` (pure), `pickTasks` (pure).
  - Reading: `loadSprint` (owner read + sync + carry-forward + visit record) and `todayCard`.
  - Changes: `taskAction` (done | skip | more | confidence), `recordLocalPractice`, `saveEvidence`, `setOnProfile`, `endSprint`.
- `src/app/api/learning/sprint/route.js`: `POST` with a zod discriminated union of actions.
- UI:
  - `src/components/learning/SprintSetup.jsx`, `SprintPlan.jsx`, `SprintDeliverable.jsx` and `TodayCard.jsx` (on `/home`).
  - `CodeWorkspace` reports Local sample-test results, counts only, no code.
- Pages: `(app)/learning/page.js` (sprint first, then the analyzer) and `(app)/learning/sprint/deliverable/page.js`.

### Data
| Collection | Shape | Indexes |
|---|---|---|
| `learningSprints` | `{userId, roleKey, budgetMin, source:{kind: analysis\|template, analysisId?, label}, skills:[{key, label, level, status: not_found\|needs_evidence\|unchecked\|evidenced, mode: practice\|show, why}], startDay "YYYY-MM-DD" (Asia/Kolkata), status: active\|completed\|ended, open?: true, tasks:[task], confidence:{skillKey: 1-3}, activity:{localRuns, localPasses}, evidence?, outcomes:{firstTaskAt?, returnAt?, evidenceAt?}, lastVisitDay, createdAt, updatedAt}` | `{userId}` unique partial `{open:true}` (`sprint_open`), `{userId, createdAt:-1}` |
| `sprintOutcomes` | `{sprintId, roleKey, type: started\|first_task_completed\|returned_within_7d\|evidence_saved, dayOffset, at}` (no text) | `{sprintId, type}` unique |

### Tasks
- **Shape:** `{id, day 1–7, order, skill, kind: quiz|dsa|curated|show|deliverable, refId?, curatedKey?, title, minutes, reason, missingNote?, state: todo|done|skipped, verified: bool, result?: {score, total, weak, via}, followUpOf?, carriedFrom?, doneAt?, note?}`.
- `id` is a short random hex string; all updates use `arrayFilters` on `id` plus the expected state, so repeats are no-ops.

### Rules
- **Skill order (`planSprint`):**
  - With an analysis, the role's skills are sorted by: analysis status (`not_found` < `needs_evidence` < not assessed < `evidenced`), then level (required first), then role order.
  - Without one, role order is used, and every status is `unchecked`.
  - Days 1–6: every skill the student marked as known keeps a Show-it day, and the highest-priority practice skills fill the rest. Day 7 is the deliverable.
- **Per-day selection (`pickTasks`), for the skill and budget B:**
  1. A matching open published quiz with `durationMin ≤ B`, shortest first.
  2. A matching published DSA problem at the allowed difficulties: B=10 easy only; B=20 easy (or medium if the skill is only weak); B=30 easy and medium. Estimated minutes: easy 15, medium 25. It must fit B, except that a 10-minute budget never gets DSA.
  3. The curated task for the skill, or the generic fallback.
  - The day is filled while the running total stays within B, always with at least one task.
  - Items already used in the sprint aren't repeated.
  - When step 3 is used because nothing published fits, `missingNote` explains it.
- **Show-it day:** for a skill marked known, the day has one `show` task ("Show your Git: link or 2–3 sentences").
- **Sync (on every owner read):**
  - **Quiz tasks:** a submitted attempt sets `done` and `verified`, with `result {score, total, weak: score/total < 0.6, via: "quiz"}`.
  - **DSA tasks:** an accepted submit sets `done` and `verified` (`via: "judge"`). A judged submit that wasn't accepted sets `result.weak` (the task stays to-do). An all-samples-passed local run (from `recordLocalPractice`) sets `done` with `verified:false`, `via:"local"`.
  - **Weak results:** a weak result adds one follow-up (guarded by `followUpOf`): another quiz, then an easier DSA problem, then the skill's curated task. An unfinished curated task that is already planned is promoted rather than duplicated.
- **Carry forward:** every to-do task (not skipped) with `day < today` gets `carriedFrom = day` and `day = today`, as one update. Done tasks are left as they are.
- **Next action:** the follow-up (to-do with `followUpOf`), then the lowest (`day`, `order`) to-do, then skipped tasks (oldest first), then the deliverable.
- **Skip:** `state: skipped`, `order` moved to the end.
- **More practice:** inserts a follow-up before the current task, which stays to-do.

### Evidence
- **Stored on the sprint:** `{link (https only), fields (role-specific, each ≤ 160 chars), writeup ≤ 1200, checklist booleans, bullet ≤ 300 (student-edited), savedAt, onProfile, profileProjectId?}`.
- `bulletDraft` fills a fixed sentence with the submitted fields only.
- **Add to profile:** `setOnProfile(true)` `$push`es a project `{id, title, link, description: bullet}` onto `profiles.projects`, guarded so it's added once, within the 10-item limit. `false` removes that project id.
- **Completing the sprint:** saving evidence marks the deliverable task done and the sprint `completed` (`open` unset).

### Outcomes
- Recorded with `updateOne(..., {$setOnInsert}, {upsert:true})` on `{sprintId, type}`:
  - `started`
  - `first_task_completed`: the first task done, verified or self-reported.
  - `returned_within_7d`: a visit from `loadSprint` on a later calendar day than `startDay`, within 7 days.
  - `evidence_saved`
- No text fields are stored.

### API
- `POST /api/learning/sprint` uses `memberPost`, so it gets the same-origin, zod, readiness, indexes and session checks.
- **Actions:**
  - `start {roleKey, budget, analysisId?, knows[]}`
  - `task {taskId, op: done|skip|more|confidence, note?, confidence?}`
  - `local {problemId, passed, total}`
  - `evidence {link, fields, writeup, checklist, bullet}`
  - `profile {value}`
  - `end`
- **Rate limits:** 120 per 10 minutes per user, and 10 starts per day.


### Rule changes made during verification
- **Known skills keep their day.** The first plan took the top 6 skills, so a skill marked "I already know this" that ranked 7th lost its Show-it task.
  - Now every known skill keeps a Show-it day, and the lowest-priority practice skill makes room.
  - Tested: Git known → Day 6 "Show your Git", and OOP drops.
- **No duplicate follow-ups.** After a weak quiz, the follow-up duplicated the curated task already planned for that day.
  - Now, if the skill's curated task is planned and unfinished, it is promoted to be the follow-up instead.
  - If it's already done, the generic task is used.
  - Tested: a single "Trace a Java method by hand", now marked follow-up.
- **Start opens the synced next action.** Start used to redirect to the task chosen before the first sync, which could already be done (for example a quiz taken earlier).
  - It now redirects to `/learning#sprint-task`, which opens the synced next action.
- **Messages after Skip, More and Done stay visible.** The explanations disappeared because the task panel remounts for the next task.
  - They now show at the plan level ("Skipped for now. It comes back after your other practice tasks.").
- **No unfinished bullet on the profile.** Adding to the profile is refused while the bullet still has `[bracketed]` gaps: "Replace the [bracketed] parts… then add it to your profile."

## Placement Sprint verification (2026-11-23)

### Automated
- `tests/sprints.test.js` (16 tests) uses an in-memory MongoDB, and all its data is test-only:
  - **Setup without a résumé:** template source; role-order skills, all `unchecked`; the first task is the Day 1 Java quiz; no DSA at 10 min; Day 7 deliverable.
  - **Missing content:** curated fallback with "No published quiz or DSA problem fits Python in 10 minutes yet…".
  - **Setup with an analysis:** order `sql, git, testing, rest, data-structures, oop, java`. "I know Git" gives a Show-it task. Another student's analysis gives 404.
  - **A known skill at lowest priority** still gets its day.
  - **Starts:** 5 concurrent starts give 1 sprint and 1 `started` outcome.
  - **Selection:** budget and difficulty rules (10 min: curated; 20 min: easy DSA; 30 min: medium, never hard), with no repeats.
  - **Returning:** the next action is the same the next day. `returned_within_7d` is recorded once, and outcome documents have exactly `{_id, at, dayOffset, roleKey, sprintId, type}`.
  - **Missed days:** Day 4 after missing Days 2–3. Tasks moved with `carriedFrom` 2 and 3, the finished Day 1 task stays, the moved work comes first, and the deliverable stays on Day 7.
  - **Weak quiz (2/5):** done, verified and weak, with exactly one follow-up, which comes next. Another student's attempt is ignored.
  - **Weak result with a curated task already planned:** that task is promoted, not duplicated.
  - **DSA:**
    - A judged wrong answer is weak, with a follow-up, and the task stays to-do.
    - Manual "done" is refused (`verified_only`).
    - Local 1/2 counts as activity only; local 2/2 completes it as unverified (`via: local`). Verified count 0.
    - A student without a sprint gets `counted: false`.
  - **Skip, More and Confidence:**
    - Skip and its repeat; "more" and its repeat give one follow-up.
    - The skipped task returns after the other practice, then the deliverable.
    - Confidence is stored separately.
  - **Evidence:**
    - The bullet uses only the submitted fields, with `[brackets]` for gaps.
    - Saving keeps it private and completes the sprint (`open` unset).
    - The outcome doesn't contain the link.
  - **Profile:** refused before evidence and while brackets remain. Two concurrent adds give 1 project with the edited bullet; remove takes it off.
  - **Ownership:** another student's task, evidence, profile and end actions all give 404, and their reads return nothing. After ending, a new sprint can start.
  - **Schema:** budget enum, https-only link, `$`-keys rejected, minimum write-up length, IST day boundary.
- `npm test`: 158/158 pass across 21 files.
- `npm run build`: compiles cleanly.

### Browser (production build, isolated in-memory database, test-only students A and B, one Java quiz, one easy DSA problem)
| Check | Result |
|---|---|
| `/home` without a sprint | No Today card |
| Setup (desktop) | Role cards, 10/20/30, optional analysis ("No — use the role template"), "Based on: role template…", and a skill check with Practise / I already know this |
| Start → first task | First task open about **2 s** after clicking Start (well under 60 s), with focus on its heading |
| Plan | Day 1: E2E Java Basics quiz plus a curated Java task (5 + 10 ≤ 20 min). Day 5: E2E Two Sum (DSA, easy). Day 6: Show your Git. Day 7: deliverable. |
| Missing content | Day 2 reads "No published quiz or DSA problem fits REST APIs in 20 minutes yet, so this is a Campus Pod practice task", with steps and "Done when" |
| Weak quiz (real UI attempt, 0/2) | Quiz task "Done · 0/2 (weak)". The Today card on `/home`: "Trace a Java method by hand · About 10 min · follow-up · You scored 0/2 on 'E2E Java Basics'…" |
| Mark done with a private note | Advances to Day 2. "2/7 practice tasks done (1 verified by quiz or judge)" |
| Skip for now | Day 2 "Skipped for now"; the next task advances; the message is shown |
| I need more practice | "Map what you know" added first, with the reason "…Then 'Write test cases before code' comes back". After it, the original comes back. |
| Missed days (test start moved 4 days earlier) | "Day 5 of 7". Days 3–4 read "Nothing left here…". Day 5 has the moved tasks marked "from Day 3/4". Day 1 is unchanged. |
| Deliverable | An `http://` link is refused with a field message and the input kept. With https it reads "Evidence saved. It's private to you." The bullet draft is live from the fields. |
| Profile opt-in | Not on the profile until **Add to my profile** is clicked; then it shows under Featured projects. Remove takes it off. Re-adding a bracketed bullet is refused. |
| Outcomes | `started`, `first_task_completed`, `returned_within_7d` (day offset 4) and `evidence_saved`, each once per sprint, with no text fields |
| Ownership | Student B's task, evidence, profile and end calls on A's real sprint id all give **404**, and A's data is unchanged. B's `/learning` shows setup, and the deliverable page shows "No active sprint". |
| Mobile 375 px (student B) | Setup, plan, first task (opened and focused), the `/home` Today card and the deliverable form, with no horizontal overflow (`scrollWidth` 375) |
| Server log | No write-up, note, link or résumé text |
| Live `:3000` (new build) | Health ok. The sprint API without a session → 401. The deliverable page redirects to login. Nothing was written to the live database. |

### Gaps
- **Local practice counting:** tested only by unit tests (`recordLocalPractice`). The in-app browser pane can't run the sandboxed runner, because it blocks null-origin frames (F11). The client hook sends counts only (`problemId`, `passed`, `total`), never code.
- **Verified DSA completion:** an accepted judge submission completing a task is unit-tested only, because no judge is configured.
- **No real accounts:** the live database has no real student sprint, because SMTP-gated sign-up blocks multi-student checks (same as F05–F16).
- **Content:** curated tasks and deliverables are Campus Pod's own written content (product configuration in `src/lib/shared/sprint-config.js`), not records. The roles are fixed to the two required for this release.


## Redesign (2026-11-23): ATS match, recommendations, builder, modules, Question Practice

### Scoring: `ats-v1` (`src/lib/server/ats-score.js`, pure)
- **Inputs:** résumé text, job description, role, opportunity.
- **Output:** `{version:"ats-v1", total 0–100, parts:{required, preferred, experience, readability}, details}`.
- **Reproducible:**
  - No randomness, clock or network.
  - Every set is de-duplicated (each requirement counts once, so repeating a word changes nothing).
  - `details` records each sub-score.
- **Rounding:** each part is rounded to 1 decimal, and the total is `Math.round` of the sum.

**Requirement levels** (`requirementsFromJD`):
- **Before any heading:** `unclear`.
- **`required`:**
  - lines under required headings (requirements, qualifications, must have, what you'll need, skills, you have…)
  - lines with inline required markers (must, required, mandatory, essential, strong)
- **`preferred`:**
  - lines under preferred headings (nice to have, preferred, bonus, good to have, plus, desirable)
  - lines with inline preferred markers
- **No headings and no markers** anywhere: every item is `unclear`.
- **Same skill on several lines:** the strongest level wins (required > unclear > preferred), and its excerpt is kept.
- **Recognition:** skills come from the shared taxonomy (`src/lib/shared/skills.js`, synonyms and abbreviations included). Lines without a recognised skill are reported as "not assessed".

**Evidence per requirement** (`classify`):
- **Evidenced** (credit 1): mentioned in a Projects, Experience or Achievements line.
- **Weak** (0.5): mentioned only in Skills, Summary, Education or other lines.
- **Not found** (0).

**Parts:**

| Part | Max | Rule |
|---|---|---|
| A. Required skills evidenced | 40 | 40 × mean credit over `required` + `unclear` items |
| B. Preferred skills evidenced | 15 | 15 × mean credit over `preferred` items |
| C. Relevant experience and keywords | 25 | See the sub-scores below |
| D. Résumé readability | 20 | See the sub-scores below |

- **Redistribution:**
  - If there are no preferred items, B's 15 points move to A (A max 55).
  - If there are no required or unclear items, A's 40 points move to B (B max 55).
  - No recognised skills at all → 422 `jd_unrecognized`.
- **C sub-scores:**
  - **c1 (5):** at least 2 lines in Projects, Experience or Achievements.
  - **c2 (5):** at least one of those lines has a number (a measurable result).
  - **c3 (5):** 5 × the share of role-title words (3+ letters, not intern, internship, junior, senior, trainee, fresher, entry, level, the, and, for, of) found in the résumé. With no words, full credit.
  - **c4 (10):** 10 × the share of distinct job-description skills mentioned anywhere in the résumé.
- **D sub-scores:**
  - **d1 (4):** extracted text ≥ 600 characters: 4; 300–599: 2.
  - **d2 (4):** standard sections recognised (summary, skills, education, experience, projects): 3 or more: 4; 2: 2.
  - **d3 (4):** an email address: 3; a phone number (10+ digits): 1.
  - **d4 (4):** 200–900 words: 4; 120–199 or 901–1300: 2.
  - **d5 (2):** no more than 10% of lines longer than 220 characters.
  - **d6 (2):** less than 2% of characters unreadable (the replacement character, or control characters).

**Limitations** (`details.limits[]`), shown in the report:
- unassessed job-description lines (count + up to 3 examples)
- unclear required-or-preferred items
- missing sections and contact details
- short extracted text
- the fixed note "proficiency isn't measured"

### Data
| Collection | Change |
|---|---|
| `learningAnalyses` | Adds `score {version, total, parts, details}`, `requirements` (via `skills[]`, each with `level: required\|preferred\|unclear`, `jdExcerpt`, `evidence`, `status: evidenced\|needs_evidence\|not_found`), `recommendations[]`, `baselineKey` (sha256 of the scoring version, opportunity, lowercased role and normalised JD), `baselineId` (the first analysis for that key), `parentId` (on a recheck), `draftId?` |
| `resumes` | Adds `source: upload\|built`, `draftId?`, `version?`. Built versions store the rendered text only. |
| `resumeDrafts` | `{userId, analysisId, baselineId, content:{contact{name,email,phone,location,links}, summary, skills[], education[{school,degree,dates,details}], experience[{title,org,dates,bullets[]}], projects[{name,tech,link,bullets[]}]}, applied[{id, kind: suggestion\|evidence, refId, skill?, section, before, after, at}], version, savedVersions[{resumeId, version, at}], createdAt, updatedAt}`. Index `{userId, updatedAt:-1}`. |
| `resumeEvidence` | `{userId, skill, source: self\|module, fields{where, what, tools, outcome, link?}, bullet, createdAt}`. Index `{userId, skill}`. |
| `learningProgress` | `{userId, skill, opened[], taskDoneAt?, checkpoint{answers, correct, total, passedAt?}, completedAt?}`. Unique `{userId, skill}`. |

### Recommendations (`recommend()` in `ats-score.js`, pure)
- **Shape:** `{id (stable hash), section, kind, skill?, current, suggested (may contain `[[key|Label]]` blanks), why, priority}`.
- **Kinds, in priority order:**
  1. `missing_required`: Projects. A new bullet template that needs where, what and outcome. It's shown with the I know / Teach me choice.
  2. `weak_required` / `weak_unclear`: Projects. "Built [[what]] using {Skill}, [[outcome]]", quoting the current Skills line.
  3. `skills_add`: Skills. A skill evidenced in a project but missing from the Skills line. No blanks.
  4. `exact_term`: Skills. The résumé uses a synonym, so the job's term is added in brackets, for example "Postgres (SQL)". No blanks.
  5. `metric`: an Experience or Projects line without a number gets ", [[result|measurable result]]".
  6. `api_detail`: an API line without detail gets "… ([[endpoints]], [[auth]], tested with [[tool]])".
  7. `summary`: a missing or unrelated summary gets "[[degree|Degree and year]] student targeting {role}, with hands-on {up to 3 evidenced skills}". Only evidenced skills are named.
- **Applying (`applyToDraft`):**
  - The server fills the blanks with the student's values (1–120 characters each).
  - A replacement swaps the matching bullet in the draft when found; otherwise the bullet goes to the first item of the section, or a new "Additional projects" item.
  - Skills additions are de-duplicated (case-insensitive).
  - Every application is recorded in `applied` and can be undone.

### Builder and PDF
- **Importing** (`importFromResume`): résumé text is split into sections by the F15 `sectionize`. Experience and Projects lines become bullets under one item each for the student to split; Skills lines are split on `, | ; •`.
- **Saving** (`saveDraft`): version-guarded, and renders `draftToText` into a new `resumes` document with `source:"built"` and version n+1. The same content twice gives the same sha256, so it reuses the version.
- **PDF** (`src/lib/server/pdf.js`, no dependency):
  - PDF 1.4 with Helvetica and Helvetica-Bold, WinAnsi-encoded text drawn with `Tj`, so it's selectable and searchable.
  - Word-wrapped with the standard Helvetica AFM widths, with A4 multi-page layout.
  - Characters outside WinAnsi become "?", and the builder warns before downloading.
  - Served by `GET /api/learning/drafts/[id]/pdf` (owner only, `Cache-Control: private, no-store`, attachment).
  - Tests extract the PDF text back with `unpdf`.

### Recheck and compare
- **`recheck(draftId)`:**
  - Saves a version if the content changed.
  - Then runs `analyze` with the baseline's opportunity, role and job description, and `parentId` set to the analysis the draft came from.
  - The baseline key matches by construction.
  - It's idempotent on `requestId`.
- **Changing the target job:** a new analysis gets a new `baselineKey`, so it becomes its own baseline.
- **`compareAnalyses(after)`:**
  - Loads the parent and the baseline, owner-scoped.
  - Refuses (409) if the baseline keys or scoring versions differ.
  - Returns the totals and part deltas, each requirement's status change, which applied edits touched each changed requirement, and the gaps that remain.

### Modules (`src/lib/shared/learning-modules.js`)
- **Content:** product content per skill: `{skill, meaning, lesson[], example{title, body}, task{steps[], doneWhen}, checkpoint[{q, options[], answer, explanation}]}`.
- **Progress:** `POST /api/learning/modules/[skill]` with `{action: open|task|checkpoint, section?, answers?}`. The checkpoint is graded on the server.

### Question Practice (`/practice`)
- **Recommendations:** `practiceSet(db, userId, {skill?, difficulty?})` takes the gaps from the latest completed scored analysis and reuses F15 matching over published open quizzes and published DSA problems.
- **Each item:** previous attempt (quiz score with a review link; DSA status). Links go to the existing quiz and coding workspace.
- **Empty state:** "No published questions for X yet".

### APIs
All use `memberPost` or owner-checked GETs, with zod:
- `POST /api/learning/analyses`: `jd` now `min(40)`. A duplicate `requestId` returns the same analysis.
- `POST /api/learning/drafts` `{action:"create", analysisId, from: resume|profile, requestId}`
- `POST /api/learning/drafts/[id]`, with these actions:
  - `{action:"save", version, content}`
  - `{action:"apply", version, suggestionId, analysisId, values}`
  - `{action:"apply_evidence", version, evidenceId}`
  - `{action:"undo", version, appliedId}`
  - `{action:"recheck", requestId}`
- `GET /api/learning/drafts/[id]/pdf`
- `POST /api/learning/evidence` `{skill, source, fields}`
- `POST /api/learning/modules/[skill]`


### Changes made during verification (redesign)
- **Exact-term suggestions:** they fired for "REST API" vs "REST APIs" (a plural only), and the suggested wording appended the term instead of showing the in-place replacement.
  - Exact-term now requires the Skills line to name the skill by a different word (singular/plural ignored).
  - The suggestion shows the replaced line, for example "Java, Postgres (SQL), Git, HTML".
- **Recommendation groups:** they followed résumé order, with Summary first. Groups are now ordered by their most urgent item, so a missing required skill (Projects) comes first.
- **Duplicate drafts:** adding evidence from a module page created a second draft. The module page now passes the report's latest draft.
- **Prefilled evidence:** the module's evidence form prefilled "what you did" with the task text. It now starts empty, so evidence is always the student's own words.
- **Mobile overflow:** module pages overflowed by 6 px at 375 px because of the code block. Grid children now have `min-width: 0`, and the code scrolls inside its own box.
- **Version conflicts:** apply and apply-evidence no longer need the client's draft version; the server merges against the current version. Saves from the editor still require it.

## Redesign verification (2026-11-23)

### Automated
- **`tests/resume-redesign.test.js`** (11 tests, in-memory MongoDB, all test-only data):
  - **Requirement extraction:**
    - Required, preferred and unclear levels, with job-description excerpts.
    - Lines without a recognised skill are reported as not assessed.
    - A job description with no headings marks everything unclear.
  - **Scoring:**
    - Same input gives the same total; the version is `ats-v1`; maxima add up to 100.
    - "Postgres" in a project line counts as SQL. Listing a skill alone is weak; not mentioning it is not found.
    - **Repeated keywords give an identical total and identical parts.**
    - Limitations are surfaced, and an unrecognisable job description gives `jd_unrecognized`.
  - **Baseline key:** ignores case and whitespace, and changes when the job changes.
  - **Recommendations:**
    - The missing required skill comes first.
    - Exact term only for SQL; skills-add for REST.
    - API detail and summary use blanks for facts.
    - Nothing outside a blank names a tool or metric.
  - **Full flow:** analyze → baseline → draft from the résumé (contact and skills imported).
    - Apply is refused without facts (`needs_facts`), then applied in place.
    - Exact term replaces "Postgres" with "Postgres (SQL)"; the missing-skill bullet adds "Testing" to Skills.
    - Re-apply is a no-op; a stale version gives 409. Undo, then redo.
    - Recheck before saving gives `unsaved`.
    - Saving the same content twice reuses version 1.
    - **Two concurrent rechecks give one analysis.**
    - Compare: After > Before. Testing improved, attributed to one edit; Docker remains.
    - Both résumé versions and the original score are preserved.
    - **A changed job description starts a new baseline and isn't comparable.**
  - **Evidence:** the bullet is exactly the student's answers. Applying adds it to Docker, and another student gets 404.
  - **PDF:**
    - Starts `%PDF-1.4`; **unpdf extracts the name, bullets, "SKILLS" and "é"**.
    - Unsupported characters are listed, and long content spills onto page 2.
  - **Modules:**
    - Graded on the server, with explanations.
    - A later miss keeps an earlier pass, and the module completes only once the task is done.
    - Progress is per student; a skill with no module gives 404.
  - **Question Practice:**
    - Gaps come from the latest report, with the previous quiz score and a review link.
    - **Docker has no material, so the set is empty.**
    - The difficulty filter works, and another student sees nothing.
  - **Privacy and duplicates:**
    - Two concurrent analyze requests give one analysis.
    - Another student gets 404 for every read and write (report, draft create, save, recheck, undo, compare).
    - `$`-keys are rejected by zod.
    - A built PDF round-trips through the real upload path, and a blank (scan-like) PDF gives `unreadable` with the fix message.
- **`tests/learning.test.js`:** updated, since the job description is now required (schema and server `needs_jd`).
- **`npm test`:** 169/169 pass across 22 files.
- **`npm run build`:** compiles cleanly.

### Browser (production build, isolated in-memory database, test-only students A and B, one published Testing quiz, one easy DSA problem)
The files were injected into the real file input with `DataTransfer`, because the pane has no file picker. Every click was a real UI click.

| Step | Result |
|---|---|
| Analyze with nothing entered | Three field messages: role, "Paste the job description…", résumé |
| Type the role and a 9-line job description; upload an image-only PDF | "We couldn't read text from this file. If it's a scan or an image, export… as a text-based PDF or as DOCX". Role and job description kept. |
| Upload a DOCX | The file card appears. The review shows the role, a job-description excerpt (9 lines, 251 characters) and the résumé. |
| Analyze résumé | Opens the report. **Estimated ATS match 58/100** with four parts: required 30/40, preferred 3.8/15, experience 11.7/25, readability 12/20. |
| Report | Requirements with job-description excerpt, résumé evidence and status. Limitations panel. Recommendations grouped by section, missing required first (after the fix). Gaps: Testing, Docker, Git. |
| Apply "add REST APIs to Skills" | The draft is created automatically: "Applied to your résumé draft." |
| API detail suggestion | Apply stays disabled until three facts are typed; the preview updates live. Then applied. |
| Teach me this skill → Testing module | Meaning, plus why the job needs it, quoting "Writing unit tests"; lesson, example, task, checkpoint |
| Checkpoint 2/3 | Explanations per answer; "2/3 (passed)". Marking the task done gives "Module complete", then "Add evidence from your task". |
| Evidence | The bullet "Wrote unit tests for the loan due-date logic using JUnit 5." built from the answers is added to the **same** draft (one draft in the database after the fix). |
| Practise questions | `/practice?skill=testing` lists the published quiz and "Open the lesson". After taking it: "Previous: Scored 1/2 — see explanations", linking to the review. `?skill=kubernetes` reads "No published questions for Kubernetes yet". |
| Builder | Three applied changes with before and after. Undo removed "REST APIs" from Skills. Typed summary edit. A "₹" warning appeared, then cleared. Preview matches. |
| Save version | "Saved as Built résumé v1. Your uploaded résumé and earlier versions are unchanged." |
| Download PDF | `200 application/pdf`, `attachment; filename="Test-Student-A-resume.pdf"`, `private, no-store`, 2.9 KB. **The downloaded bytes extract (unpdf) to the full résumé text.** |
| Recheck ATS match | Opens compare: **Before 58 → After 79, +21 points**. Required +10, experience +9.1, readability +2, preferred 0. Testing went from Not found to Evidenced, credited to the evidence edit. Remaining gaps: Docker and Git, with Learn and Practise links. |
| `/learning` history | "79/100 · recheck" (Built résumé v1) and "58/100 · baseline" (the DOCX) |
| Student B | A's report, compare and build pages give **404**. PDF 404. Apply, save, recheck and create-draft calls give 404. B's `/learning` and `/practice` show none of A's data. A module opened with A's report id shows only generic text. |
| Mobile 375 px | `/learning`, report, builder, compare, `/practice` and modules: `scrollWidth` 375 (after the module fix) |
| Server log | Only startup lines: no résumé, job-description, draft or evidence text |
| Live `:3000` (new build) | Health ok. `/practice` and `/learning/build/…` redirect to login. The PDF API without a session gives 401. `robots.txt` disallows `/practice`. Nothing was written to the live database. |

### Gaps and limits
- **The score is Campus Pod's own estimate (`ats-v1`).** Recognition is limited to the shared skill taxonomy; other terms are listed as not assessed. Real ATS products differ, and the report says so.
- **Learning modules** cover 17 skills: Java, Python, SQL, REST, testing, Git, data structures, algorithms, OOP, pandas, data cleaning, statistics, data visualisation, JavaScript, React, auth and Docker. Other skills show "No lesson yet". Modules are product content and still need review by a subject expert.
- **PDF:** standard Helvetica (WinAnsi) only. Characters outside it, such as ₹ or Devanagari, print as "?", and the builder warns first. The layout is single-column by design.
- **Importing a résumé into the builder** is heuristic: Experience and Projects lines arrive as bullets under one item each, for the student to split. In the check, the project title "Library Tracker" arrived as a bullet.
- **No real students:** two real students haven't used this on the live database, because sign-up still needs SMTP (same as F05–F16).
- **Old reports:** analyses made before the redesign open as "Analyzed before ATS scoring" and ask to analyze again; they aren't re-scored automatically.
