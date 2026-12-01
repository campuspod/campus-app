# Database schema

MongoDB through the official driver. There's no ODM, no seed data, and no migrations that delete. Database name: `MONGODB_DB` (production: `campuspod`).

- **Shapes**: enforced at the edges by strict zod schemas (`src/lib/server/schemas.js`) and by the service modules that write each collection. MongoDB itself has no `$jsonSchema` validators.
- **Indexes**: `ensureIndexes()` in `src/lib/server/indexes.js` creates them. It runs once per process before the first write and is idempotent. Run `npm run db:indexes` after each deploy.
- **IDs**:
  - User IDs are Better Auth `user._id` ObjectIds, stored as **strings** in other collections (`authorId`, `userId`, `memberIds[]`, …).
  - Record references (`hackathonId`, `postId`, …) are ObjectIds unless noted.
- **Deletes**: the app soft-deletes member content (`status: deleted|removed`, `cancelled`, `archived`).
  - The only hard deletes are narrow and scoped, each removing one record that the action itself owns:
    - a user deleting their own résumé or analysis
    - removing a connection, or declining or withdrawing a connection request
    - unliking a post
    - consuming or replacing an email code challenge
    - freeing `hackathonEntrants` slots when a registration is rejected
  - TTL expiry applies to short-lived records (codes, rate limits, setup tokens, notifications after 180 days).

Shapes below come from the feature TRDs and the code; the TRD is the detailed reference. `?` marks an optional field.

## Identity & access

| Collection | Shape | Indexes |
|---|---|---|
| `user` (Better Auth) | `{name, email, emailVerified, image?, createdAt, updatedAt, collegeId?, roles[], mobile?, facultyCollegeId?}`. `image` is a Cloudinary delivery URL (F18). `collegeId`, `roles` and `facultyCollegeId` are `input:false` (they can't be set by the client). | `email` unique |
| `session`, `account`, `verification` (Better Auth) | Managed by Better Auth: sessions (7-day expiry), scrypt password hash in `account`. | Better Auth's own |
| `emailChallenges` | `{email, purpose, codeHash, attempts, expiresAt, verifiedAt?, collegeId}` | `{email,purpose}` unique; TTL `expiresAt` |
| `ownerSetup` | `{tokenHash, email, expiresAt, usedAt?}` | TTL `expiresAt` |
| `rateLimits` | `{key: "<name>:<scope>:<bucket>", count, expiresAt}` | `key` unique; TTL |
| `auditLog` | `{at, actorId, action, target:{type,id}, details}`. Written by roles, colleges, CMS, moderation, rewards, events, hackathons and feature flags. Read only by `/admin/audit` (F21). | `{at:-1}`, `{"target.id":1}`, `{action:1, at:-1}` |

## Colleges & CMS

| Collection | Shape | Indexes |
|---|---|---|
| `colleges` | `{name, website, domains[], status:"approved", region?, createdAt, approvedBy?, requestId?}`. Real colleges only, via admin approval or the verified import. | `domains` unique (partial: approved) |
| `collegeRequests` | `{name, website, domain, status: pending\|approved\|rejected, submittedAt, decidedAt?, decidedBy?, reason?, collegeId?}` | `domain` unique (partial: pending); `{status, submittedAt:-1}` |
| `settings` | `{_id: "brand"\|"landing", draft, published, version, updatedAt, updatedBy, publishedAt, publishedBy}`. F21 adds `{_id: "features", flags{<key>: bool}, changes{<key>: {at, by}}, version, updatedAt, updatedBy}`; a missing key means on. | `_id` |
| `announcements` | `{title, body, link?, audience: "all"\|collegeId, startsAt, endsAt?, status: draft\|published\|archived, version, createdBy, createdAt, updatedBy, updatedAt, publishedAt?}` | `{status, startsAt:-1}`, `{audience}` |
| `placements` | Same lifecycle; `{sponsor, kind, title, link, theme, art, audience, startsAt, endsAt, …}` | same |
| `opportunities` (F20) | Same lifecycle; `{title, organization, type: internship\|job\|fellowship\|scholarship\|program, workMode: remote\|onsite\|hybrid, location, compensation\|null, eligibility\|null, description, applyLink, sourceLink, audience, startsAt (visible from), endsAt (apply by), …}`. Real postings only, each with its official source. | `{status, endsAt}`, `{audience}` |

## Profiles & social

| Collection | Shape | Indexes |
|---|---|---|
| `profiles` | `{_id: userId, name, nameLower, program, gradYear, city, about, github, linkedin, skills[], skillsLower[], achievements[], projects[], certificates[], updatedAt, completedAt?}` | `nameLower`, `skillsLower` |
| `connections` | `{pair: "<minId>:<maxId>", users:[a,b], requester, recipient, status: pending\|accepted, createdAt, respondedAt?}` | `pair` unique; `{users, status}` |
| `posts` | `{authorId, collegeId, kind: text\|code\|achievement\|poll\|photo, text, code?{language,source}, achievement?{title,link}, poll?{options[{id,text,votes}], total}, photo?{cloud, publicId, version, width, height, alt}, status: active\|deleted\|removed, likeCount, commentCount, reportCount, createdAt, deletedAt?, removedAt?, removedBy?}` | `{collegeId, createdAt:-1}`, `{authorId, createdAt:-1}`, `{status, reportCount:-1}` |
| `postLikes` | `{postId, userId, createdAt}` | `{postId,userId}` unique |
| `postComments` | `{postId, authorId, text, status, createdAt}` | `{postId, createdAt}` |
| `postReports` | `{postId, reporterId, reason, note, status: open\|dismissed\|actioned, createdAt, decidedAt?, decidedBy?}` | `{postId,reporterId}` unique; `{status, createdAt}` |
| `pollVotes` | `{postId, userId, optionId}` | `{postId,userId}` unique |
| `notifications` | `{userId, category, type, actorId?, subject, text, link, refId?, dedupeKey?, readAt, createdAt}` | `{userId, createdAt:-1}`, `{userId, readAt}`, `{userId, dedupeKey}` unique (partial), TTL 180 days |
| `notificationPrefs` | `{_id: userId, team, hackathon, event, social, quiz, inApp, email, updatedAt}` | `_id` |
| `messages` | `{thread: "direct:<pair>"\|"team:<teamId>", kind, users?[a,b], teamId?, senderId, text, createdAt}` | `{thread, _id:-1}`, `{users, _id:-1}` |
| `messageRequests` | `{_id: pairKey, users[a,b], sender, recipient, text, status: pending\|accepted\|rejected, createdAt, decidedAt?}` | `_id` |
| `messageReads` | `{_id: "<userId>\|<thread>", userId, thread, lastId, at}` | `{userId}` |

## Teams, events, hackathons

| Collection | Shape | Indexes |
|---|---|---|
| `teams` | `{name, type, summary, about, workMode, commitment, status: recruiting\|paused\|closed, roles[{id,title,skills[],skillsLower[],openings,contribution}], members[{userId,roleTitle,lead,joinedAt}], memberIds[], leadId, collegeId, version, createdAt, updatedAt}` | `{status, updatedAt:-1}`, `memberIds`, `roles.skillsLower` |
| `teamRequests` | `{teamId, roleId, roleTitle, userId, message, status: pending\|accepted\|declined\|withdrawn, createdAt, decidedAt?, decidedBy?}` | `{teamId,userId}` unique (partial: pending); `{userId, createdAt:-1}`; `{teamId, status}` |
| `events` | `{title, summary, description, category, mode, location, startsAt, endsAt, registrationClosesAt, capacity\|null, joinLink, registeredCount, status: draft\|published\|cancelled, cancelReason?, organizerIds[], version, createdAt, updatedAt}` | `{status, startsAt}`, `organizerIds` |
| `eventRegistrations` | `{eventId, userId, status: registered\|cancelled, createdAt, cancelledAt?}` | `{eventId,userId}` unique (partial: registered); `{userId, status}` |
| `hackathons` | `{title, summary, description, location, mode, teamSize{min,max}, registrationClosesAt, startsAt, endsAt, criteria[{id,name,max}], rounds[{id,name,brief,dueAt,status,results?}], organizerIds[], judgeIds[], status: draft\|published\|archived, version, …}` | `{status, registrationClosesAt}`, `organizerIds`, `judgeIds` |
| `hackathonRegistrations` | `{hackathonId, teamId, teamName, leadId, memberIds[], status: pending\|approved\|rejected, createdAt, decidedAt?, decidedBy?}` | `{hackathonId,teamId}` unique; `{hackathonId,status}`; `memberIds` |
| `hackathonEntrants` | `{hackathonId, userId, registrationId}`: one team per person per hackathon | `{hackathonId,userId}` unique |
| `hackathonSubmissions` | `{hackathonId, roundId, registrationId, demoLink, deckLink, notes, submittedBy, submittedAt}` | `{roundId,registrationId}` unique |
| `evaluations` | `{hackathonId, roundId, registrationId, judgeId, scores{criterionId:int}, feedback, status: draft\|submitted, updatedAt, submittedAt?}` | `{roundId,registrationId,judgeId}` unique |

## Quizzes, DSA, rankings, rewards

| Collection | Shape | Indexes |
|---|---|---|
| `quizzes` | `{title, topic, kind: daily\|weekly, tags[], durationMin, opensAt, closesAt, questions[{id,prompt,options[{id,text}],correctOptionId,explanation}], status, version, createdBy, createdAt, updatedAt}` | `{status, kind, opensAt:-1}` |
| `quizAttempts` | `{quizId, userId, startedAt, deadline, answers{qid:optionId}, status: in_progress\|submitted, submittedAt?, score, total, timeTakenMs, autoSubmitted?}` | `{quizId,userId}` unique; `{userId, submittedAt:-1}`; `{status, submittedAt}` |
| `dsaProblems` | `{title, topic, difficulty, companies[], companiesLower[], statement, constraints, examples[], languages[], timeLimitMs, sampleTests[], hiddenTests[], status, version, importKey?, createdBy, createdAt, …}`. Hidden tests are never sent to the browser. | `{status, companiesLower}`, `{status, topic}`, `importKey` unique (partial) |
| `dsaDrafts` | `{problemId, userId, language, code, updatedAt}` | `{problemId,userId,language}` unique; `{userId}` |
| `dsaSubmissions` | `{problemId, userId, language, code, kind: run\|submit, verdict, passed, total, cases?[] (samples only), message, attemptId?, proctored?, createdAt}` | `{userId, problemId, createdAt:-1}`, `{kind, verdict, createdAt}` |
| `dsaAttempts` | `{problemId, userId, language, status: active\|paused\|submitted\|cancelled, open?, startedAt, endedAt?, events[], counts{pauses,fullscreenExits,hidden}, …}` | `{userId,problemId}` unique (partial: open); `{userId, startedAt:-1}` |
| `rankingSnapshots` | `{period, kind: student\|college, scope: "india"\|"college:<id>", status:"published", periodLabel, rows[{rank,userId?,collegeId?,name,quiz?,dsa?,points}], publishedAt, publishedBy}` | `{period,kind,scope}` unique; `{status,kind,scope,publishedAt:-1}` |
| `rewards` | `{_id: "YYYY-MM", title, description, eligibility, status: draft\|published, winner?{userId,name,points,rank,awardedAt,awardedBy}, updatedAt}` | `_id` |

## Personalized Learning (F15)

All owner-scoped by `userId`.

| Collection | Shape (abridged) | Indexes |
|---|---|---|
| `resumes` | `{userId, fileName, type: pdf\|docx, size, sha256, text, chars, source: upload\|built, draftId?, version?, createdAt}`: extracted text only, no file | `{userId, createdAt:-1}`; `{userId,sha256}` unique |
| `learningAnalyses` | `{userId, requestId, resumeId, target{…}, source, status, skills[], score{version,total,parts,details}, recommendations[], baselineKey, createdAt}` | `{userId,requestId}` unique; `{userId, createdAt:-1}`; `{userId, baselineKey, createdAt}` |
| `resumeDrafts` | `{userId, requestId, analysisId, baselineId, content{contact,summary,skills,education,experience,projects}, applied[], version, updatedAt}` | `{userId,requestId}` unique; `{userId, updatedAt:-1}` |
| `resumeEvidence` | `{userId, skill, source: self\|module, fields{where,what,tools,outcome,link?}, bullet, createdAt}` | `{userId, skill}` |
| `learningProgress` | `{userId, skill, opened[], taskDoneAt?, checkpoint{…}, completedAt?}` | `{userId,skill}` unique |
| `learningSprints` | `{userId, roleKey, budgetMin, source{…}, skills[], startDay, open?, …, createdAt}` | `{userId}` unique (partial: open); `{userId, createdAt:-1}` |
| `sprintOutcomes` | `{sprintId, roleKey, type, dayOffset, at}`: no text | `{sprintId,type}` unique |

## MVP Kit sections (F23–F29)

All student collections are owner-scoped by `userId`. F23 adds no collection: mastery is derived on read from `quizAttempts`, `dsaSubmissions`, `learningProgress` and `recallAttempts`.

| Collection | Shape (abridged) | Indexes |
|---|---|---|
| `recallAttempts` (F24) | `{userId, item: quiz:<quizId>:<qid>, skill, day (IST), optionId, correct, rating, at}` | `{userId,item,day}` unique; `{userId, at:-1}` |
| `studyPlans` (F25) | `{userId, goal{template,track}, dailyMinutes, days[], deadline, languages[], consent{version,at}, updatedAt}` | `{userId}` unique |
| `dailyPlans` (F25) | `{userId, day, version, tasks[{id,kind,title,href,minutes,reason,priority,carried,doneAt}], budget, restDay, cause, createdAt}`: versions immutable except `doneAt` | `{userId,day,version}` unique; `{userId, day:-1}` |
| `studentEligibility` (F26) | `{userId, cgpa, batch, branch, backlogs, updatedAt}`: self-reported, each nullable | `{userId}` unique |
| `applications` (F26/F28) | `{userId, opportunityId, stage, history[{from,to,reason,at,by}], verification{status: self_reported\|requested\|verified\|declined, by?, at?, note?}}` | `{userId,opportunityId}` unique; `{userId, updatedAt:-1}`; `{verification.status, userId}` |
| `interviewQuestions` (F27) | CMS item: `{title, round, skill, keyPoints, followUp, modelAnswer, audience, startsAt, endsAt, status, version}` | `{status, round, skill}` |
| `interviewSessions` (F27) | `{userId, round, skill, questions[frozen snapshot], answers{}, status: started\|submitted\|self_scored, deadline, ratings{}}` | `{userId, startedAt:-1}`; `{userId}` unique (partial: started) |
| `opportunities` (F26/F28 additions) | `+ {minCgpa, batches[], branches[], maxBacklogs}`; college CSV rows also `{externalId, importId, source: college_csv}` | `+ {audience, externalId}` unique (partial: externalId string) |
| `deletionRequests` (F29) | `{userId, status: pending\|cancelled\|completed, requestedAt, cancelledAt?}` | `{userId}` unique (partial: pending); `{status, requestedAt}` |

## Not in the database
- **Files.** Profile photos and post photos live in Cloudinary (F18); only `{cloud, publicId, version, …}` references and delivery URLs are stored. Résumé files are parsed and discarded.
- **Secrets.** Env only.
