# F10 Quiz hub — PRD

References:
- S14: Quiz hub with the Daily and Weekly cards, Recent attempts, and Your progress.
- S18: "Create quiz" and the Quiz library entry.

Quiz names, scores and dates are layout only. No quizzes are seeded.

## Users
- Admins author quizzes in the **Quiz library**.
- Signed-in members take them.

## Scope
1. **Admin quiz library** (`/admin/quizzes`):
   - Fields: title, topic, type (Daily / Weekly), duration in minutes, an open window (opens → closes), and 1–30 multiple-choice questions.
   - Each question has 2–6 options, exactly one correct answer, and an optional explanation.
   - Lifecycle: Draft → Published → Archived. Published quizzes are read-only. Archive and create a new one to change a quiz.
   - The library shows attempt counts and the average score.
2. **Quiz hub** (`/quizzes`, dual-theme dark & light via `cp-theme` + header `ThemeToggle`):
   - **Hero banner**: `QUIZ HUB` (`Practice. Compete. Improve.`) with subtle geometric grid and thin trophy emblem.
   - **Daily quiz** and **Weekly quiz** cards: open quiz with latest open time showing topic, question count, minutes, and "Start Quiz" / "Continue" / "Completed · score · Review".
   - **Practice by Subject**: `DSA`, `DBMS`, `OOPs`, `CN`, `OS`, and `More` tiles linking to `/practice` skill filters (`View All` -> `/practice`).
   - **Your progress**: SVG accuracy ring and real current-month completed quizzes, accuracy percentage, and quiz points (`correct × 10`).
   - **Recent attempts** table: quiz (linked to review), `Daily` / `Weekly` type badge, score, accuracy %, `+Points`, completed date (plus `View All` toggle when more than 3 attempts exist).
   - **Top performers**: live top 3 India student standings (`View Rankings` -> `/rankings`).
   - Honest empty states when no quiz is open, no attempts exist, or no standings exist.
3. **Take a quiz** (`/quizzes/[id]`):
   - **Start** creates your one attempt. The timer runs from the start and is capped at the quiz's close time.
   - Answers autosave as you pick them. **Submit** scores on the server.
   - Questions are shown without answers. Correct answers and explanations are never sent until your attempt is submitted.
   - After the deadline (plus a 30-second grace period), the attempt is finalised from the last saved answers.
4. **Review** (`/quizzes/[id]/review`): only after you've submitted. Shows each question with your choice, the correct choice and the explanation.

## Rules
- One attempt per member per quiz. Starting twice returns the same attempt.
- Scoring happens only on the server, from stored answers. The client never sends a score.
- Answers are saved only while the attempt is in progress and before the deadline plus grace.
- Admin-only authoring. Students only see quizzes that are published and inside their open window.

## Acceptance criteria
- AC1: Role checks: admin for the library, session for taking quizzes. Ownership checks on attempts.
- AC2: No answer leakage. The API and pages never send `correctOptionId` or explanations to the student before submission (tested).
- AC3: Timer enforcement and one attempt are safe under concurrency (tested).
- AC4: Without a database: unavailable states and 503. Empty states. No seeded quizzes.
- AC5: Matches S14 at 1280 px, works at 375 px, and is `noindex`.
