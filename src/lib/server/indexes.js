import "server-only";

/**
 * createIndex that tolerates an equivalent index created under another name
 * (e.g. Better Auth's own "user_email_uidx"): MongoDB code 85 means the same key
 * spec already exists, so the index we need is present.
 */
function idx(db, collection, keys, options) {
  return db
    .collection(collection)
    .createIndex(keys, options)
    .catch((err) => {
      if (err?.code === 85) return null;
      throw err;
    });
}

/** Create the indexes F01 relies on. Runs once per process; idempotent. */
export function ensureIndexes(db) {
  if (!globalThis.__campuslabIndexes) {
    globalThis.__campuslabIndexes = Promise.all([
      idx(db, "user", { email: 1 }, { unique: true }),
      idx(db, "colleges", 
        { domains: 1 },
        { unique: true, partialFilterExpression: { status: "approved" } },
      ),
      idx(db, "collegeRequests", 
        { domain: 1 },
        { unique: true, partialFilterExpression: { status: "pending" } },
      ),
      idx(db, "collegeRequests", { status: 1, submittedAt: -1 }),
      idx(db, "emailChallenges", { email: 1, purpose: 1 }, { unique: true }),
      idx(db, "emailChallenges", { expiresAt: 1 }, { expireAfterSeconds: 0 }),
      idx(db, "rateLimits", { key: 1 }, { unique: true }),
      idx(db, "rateLimits", { expiresAt: 1 }, { expireAfterSeconds: 0 }),
      idx(db, "ownerSetup", { expiresAt: 1 }, { expireAfterSeconds: 0 }),
      idx(db, "auditLog", { at: -1 }),
      idx(db, "auditLog", { "target.id": 1 }),
      idx(db, "auditLog", { action: 1, at: -1 }),
      idx(db, "announcements", { status: 1, startsAt: -1 }),
      idx(db, "announcements", { audience: 1 }),
      idx(db, "placements", { status: 1, startsAt: -1 }),
      idx(db, "placements", { audience: 1 }),
      idx(db, "opportunities", { status: 1, endsAt: 1 }),
      idx(db, "opportunities", { audience: 1 }),
      idx(db, "profiles", { nameLower: 1 }),
      idx(db, "profiles", { skillsLower: 1 }),
      idx(db, "connections", { pair: 1 }, { unique: true }),
      idx(db, "connections", { users: 1, status: 1 }),
      idx(db, "teams", { status: 1, updatedAt: -1 }),
      idx(db, "teams", { memberIds: 1 }),
      idx(db, "teams", { "roles.skillsLower": 1 }),
      idx(db, "teamRequests", 
        { teamId: 1, userId: 1 },
        { unique: true, partialFilterExpression: { status: "pending" } },
      ),
      idx(db, "teamRequests", { userId: 1, createdAt: -1 }),
      idx(db, "teamRequests", { teamId: 1, status: 1 }),
      idx(db, "hackathons", { status: 1, registrationClosesAt: 1 }),
      idx(db, "hackathons", { organizerIds: 1 }),
      idx(db, "hackathons", { judgeIds: 1 }),
      idx(db, "hackathonRegistrations", { hackathonId: 1, teamId: 1 }, { unique: true }),
      idx(db, "hackathonRegistrations", { hackathonId: 1, status: 1 }),
      idx(db, "hackathonRegistrations", { memberIds: 1 }),
      idx(db, "hackathonEntrants", { hackathonId: 1, userId: 1 }, { unique: true }),
      idx(db, "hackathonSubmissions", { roundId: 1, registrationId: 1 }, { unique: true }),
      idx(db, "evaluations", { roundId: 1, registrationId: 1, judgeId: 1 }, { unique: true }),
      idx(db, "events", { status: 1, startsAt: 1 }),
      idx(db, "events", { organizerIds: 1 }),
      idx(db, "eventRegistrations", 
        { eventId: 1, userId: 1 },
        { unique: true, partialFilterExpression: { status: "registered" } },
      ),
      idx(db, "eventRegistrations", { userId: 1, status: 1 }),
      idx(db, "posts", { collegeId: 1, createdAt: -1 }),
      idx(db, "posts", { authorId: 1, createdAt: -1 }),
      idx(db, "posts", { status: 1, reportCount: -1 }),
      idx(db, "postLikes", { postId: 1, userId: 1 }, { unique: true }),
      idx(db, "postComments", { postId: 1, createdAt: 1 }),
      idx(db, "postReports", { postId: 1, reporterId: 1 }, { unique: true }),
      idx(db, "postReports", { status: 1, createdAt: 1 }),
      idx(db, "pollVotes", { postId: 1, userId: 1 }, { unique: true }),
      idx(db, "resumes", { userId: 1, createdAt: -1 }),
      idx(db, "resumes", { userId: 1, sha256: 1 }, { unique: true }),
      idx(db, "learningAnalyses", { userId: 1, requestId: 1 }, { unique: true }),
      idx(db, "learningAnalyses", { userId: 1, createdAt: -1 }),
      idx(db, "learningSprints", { userId: 1 }, { unique: true, partialFilterExpression: { open: true }, name: "sprint_open" }),
      idx(db, "learningSprints", { userId: 1, createdAt: -1 }),
      idx(db, "learningAnalyses", { userId: 1, baselineKey: 1, createdAt: 1 }),
      idx(db, "resumeDrafts", { userId: 1, requestId: 1 }, { unique: true }),
      idx(db, "resumeDrafts", { userId: 1, updatedAt: -1 }),
      idx(db, "resumeEvidence", { userId: 1, skill: 1 }),
      idx(db, "learningProgress", { userId: 1, skill: 1 }, { unique: true }),
      // F24 revision: one recall observation per item per local day.
      idx(db, "recallAttempts", { userId: 1, item: 1, day: 1 }, { unique: true }),
      idx(db, "recallAttempts", { userId: 1, at: -1 }),
      // F25 study plan: one settings doc per user; immutable plan versions per local day.
      idx(db, "studyPlans", { userId: 1 }, { unique: true }),
      idx(db, "dailyPlans", { userId: 1, day: 1, version: 1 }, { unique: true }),
      idx(db, "dailyPlans", { userId: 1, day: -1 }),
      // F26 eligibility details + application tracking.
      idx(db, "studentEligibility", { userId: 1 }, { unique: true }),
      idx(db, "applications", { userId: 1, opportunityId: 1 }, { unique: true }),
      idx(db, "applications", { userId: 1, updatedAt: -1 }),
      // F27 interview practice: one active session per user.
      idx(db, "interviewSessions", { userId: 1, startedAt: -1 }),
      idx(db, "interviewSessions", { userId: 1 }, { unique: true, partialFilterExpression: { status: "started" }, name: "interview_active" }),
      idx(db, "interviewQuestions", { status: 1, round: 1, skill: 1 }),
      // F28 college CSV drives: external ids are unique per college.
      idx(db, "opportunities", { audience: 1, externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $type: "string" } }, name: "college_external_id" }),
      idx(db, "applications", { "verification.status": 1, userId: 1 }),
      // F29: one pending account-deletion request per user.
      idx(db, "deletionRequests", { userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" }, name: "deletion_pending" }),
      idx(db, "deletionRequests", { status: 1, requestedAt: 1 }),
      idx(db, "sprintOutcomes", { sprintId: 1, type: 1 }, { unique: true }),
      idx(db, "notifications", { userId: 1, createdAt: -1 }),
      idx(db, "notifications", { userId: 1, readAt: 1 }),
      idx(db, "notifications", 
        { userId: 1, dedupeKey: 1 },
        { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } },
      ),
      idx(db, "notifications", { createdAt: 1 }, { expireAfterSeconds: 180 * 86400 }),
      idx(db, "quizzes", { status: 1, kind: 1, opensAt: -1 }),
      idx(db, "quizAttempts", { quizId: 1, userId: 1 }, { unique: true }),
      idx(db, "quizAttempts", { userId: 1, submittedAt: -1 }),
      idx(db, "dsaProblems", { status: 1, companiesLower: 1 }),
      idx(db, "dsaProblems", { status: 1, topic: 1 }),
      idx(db, "dsaProblems", { importKey: 1 }, { unique: true, partialFilterExpression: { importKey: { $exists: true } }, name: "dsa_import_key" }),
      idx(db, "dsaDrafts", { problemId: 1, userId: 1, language: 1 }, { unique: true }),
      idx(db, "dsaAttempts", { userId: 1, problemId: 1 }, { unique: true, partialFilterExpression: { open: true }, name: "dsa_attempt_open" }),
      idx(db, "dsaAttempts", { userId: 1, startedAt: -1 }),
      idx(db, "messages", { thread: 1, _id: -1 }),
      idx(db, "messages", { users: 1, _id: -1 }),
      idx(db, "messageReads", { userId: 1 }),
      idx(db, "dsaDrafts", { userId: 1 }),
      idx(db, "dsaSubmissions", { userId: 1, problemId: 1, createdAt: -1 }),
      idx(db, "dsaSubmissions", { kind: 1, verdict: 1, createdAt: 1 }),
      idx(db, "quizAttempts", { status: 1, submittedAt: 1 }),
      idx(db, "rankingSnapshots", { period: 1, kind: 1, scope: 1 }, { unique: true }),
      idx(db, "rankingSnapshots", { status: 1, kind: 1, scope: 1, publishedAt: -1 }),
    ]).catch((err) => {
      globalThis.__campuslabIndexes = null;
      throw err;
    });
  }
  return globalThis.__campuslabIndexes;
}
