# F27 — Interview practice (PodInterview, text-first)

Source: MVP Kit v1.1. This covers module **PodInterview**, screen **U08**, and backlog item **CP-011** (text interview and rubric).

## Problem
Students rarely practise explaining their answers out loud or in writing. When they do, nobody tells them what a complete answer looks like.

## What changes
1. **Admins: Interview questions (CMS, draft → published → archived)**
   - Each question has:
     - the question text
     - round: Technical or HR
     - an optional primary skill
     - **key points** a complete answer should cover, one per line
     - an optional follow-up question
     - an optional model answer
     - an audience: everyone or one college
     - a visibility window
   - The questions are Campus Pod's own written content, entered by an admin and reviewed before publishing. Nothing is seeded.
2. **Students: `/interview` ("Interview Practice", after Study Plan)**
   - **Start a practice round.**
     - Choose a round: Technical or HR.
     - Optionally choose a skill. Only skills that have published questions are offered.
     - Up to 3 questions are picked deterministically: questions the student hasn't seen come first, and the oldest-seen come after.
     - A session lasts about 25 minutes. The timer is shown but doesn't punish: answers are always saved.
   - **Answer** each question, and its follow-up, in writing (up to 3,000 characters each). Answers autosave.
   - **Submit.** Only after submitting does the student see each question's key points and model answer.
   - **Score yourself** on the kit's anchored rubric, on each dimension that applies:
     - Technical correctness (Technical round only)
     - Reasoning
     - Communication clarity
     - Evidence and examples

     Each dimension is scored 0–4, using these anchors:
     - 0: absent
     - 1: major gaps
     - 2: partial
     - 3: mostly correct
     - 4: complete and justified
   - **Action list.** Every dimension scored 2 or less gets a concrete next step. A Technical answer with a skill also links to that skill's practice.
   - **History.** The last 10 sessions are listed with their self-scores, labelled **"Self-assessed"**.
3. **AI feedback stays off.** No AI provider is configured, so the page shows "AI feedback isn't set up yet" as a visibly disabled feature. Per the kit, nothing is faked and there's no hiring recommendation.

## Rules
- Self-scores are **not** mastery evidence and never change F23 or readiness. They are self-reported.
- There is no voice, video, facial or emotion analysis. The recorded-voice beta is out of scope.
- A student sees only their own sessions. One active session at a time; starting another returns the active one.
- Questions are frozen into the session when it starts. Editing a question later doesn't change past sessions.
- Key points and model answers are sent to the browser only after the student submits.

## Out of scope
- AI evaluation and AI follow-ups (they need an approved AI provider)
- the voice beta
- human reviewer queues
