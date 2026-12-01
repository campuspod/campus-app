import "server-only";
import { ObjectId } from "mongodb";

/**
 * F29 "Your data": owner-only export, learning-data deletion and account-deletion requests.
 * Never exports auth secrets (Better Auth "account"/"session"/"verification" collections are
 * deliberately absent) or anyone else's records.
 */
export const FRESH_MS = 15 * 60_000;

export const EXPORT_SOURCES = [
  { collection: "posts", key: "authorId" },
  { collection: "quizAttempts", key: "userId" },
  { collection: "dsaSubmissions", key: "userId" },
  { collection: "dsaDrafts", key: "userId" },
  { collection: "dsaAttempts", key: "userId", omit: ["submitKey"] },
  { collection: "learningProgress", key: "userId" },
  { collection: "learningAnalyses", key: "userId" },
  { collection: "learningSprints", key: "userId" },
  { collection: "resumes", key: "userId" },
  { collection: "resumeDrafts", key: "userId" },
  { collection: "resumeEvidence", key: "userId" },
  { collection: "recallAttempts", key: "userId" },
  { collection: "studyPlans", key: "userId" },
  { collection: "dailyPlans", key: "userId" },
  { collection: "studentEligibility", key: "userId" },
  { collection: "applications", key: "userId" },
  { collection: "interviewSessions", key: "userId" },
  { collection: "eventRegistrations", key: "userId" },
  { collection: "teamRequests", key: "userId" },
  { collection: "notifications", key: "userId", omit: ["dedupeKey"] },
];

/** Created by the MVP Kit sections (F24–F28); self-serve deletion removes exactly these. */
export const LEARNING_COLLECTIONS = ["recallAttempts", "studyPlans", "dailyPlans", "studentEligibility", "applications", "interviewSessions"];

export const isFresh = (session, now = new Date()) => Boolean(session?.createdAt) && now.getTime() - new Date(session.createdAt).getTime() <= FRESH_MS;

function plain(v) {
  if (v instanceof ObjectId) return String(v);
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object" && !(v instanceof Uint8Array) && v._bsontype !== "Binary") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  if (v && (v instanceof Uint8Array || v._bsontype === "Binary")) return "[binary file omitted]";
  return v;
}

export async function exportData(db, userId, now = new Date()) {
  userId = String(userId);
  const [user, profile] = await Promise.all([
    ObjectId.isValid(userId) ? db.collection("user").findOne({ _id: new ObjectId(userId) }, { projection: { name: 1, email: 1, image: 1, collegeId: 1, roles: 1, createdAt: 1 } }) : null,
    db.collection("profiles").findOne({ _id: userId }),
  ]);
  const data = {};
  await Promise.all(
    EXPORT_SOURCES.map(async (s) => {
      const docs = await db.collection(s.collection).find({ [s.key]: userId }).limit(5000).toArray();
      data[s.collection] = docs.map((d) => {
        const copy = { ...d };
        for (const k of s.omit || []) delete copy[k];
        return plain(copy);
      });
    }),
  );
  return { exportedAt: now.toISOString(), format: "campus-pod-export-v1", account: plain(user || { id: userId }), profile: plain(profile), data };
}

export async function deleteLearningData(db, userId) {
  userId = String(userId);
  const counts = {};
  for (const c of LEARNING_COLLECTIONS) counts[c] = (await db.collection(c).deleteMany({ userId })).deletedCount;
  return counts;
}

export async function deletionStatus(db, userId) {
  const r = await db.collection("deletionRequests").findOne({ userId: String(userId), status: "pending" });
  return r ? { pending: true, requestedAt: r.requestedAt.toISOString() } : { pending: false, requestedAt: null };
}

export async function requestAccountDeletion(db, userId, now = new Date()) {
  try {
    await db.collection("deletionRequests").insertOne({ userId: String(userId), status: "pending", requestedAt: now });
  } catch (e) {
    if (e?.code !== 11000) throw e;
  }
  return deletionStatus(db, userId);
}

export async function cancelAccountDeletion(db, userId, now = new Date()) {
  await db.collection("deletionRequests").updateOne({ userId: String(userId), status: "pending" }, { $set: { status: "cancelled", cancelledAt: now } });
  return deletionStatus(db, userId);
}

/** Admin view: pending requests with the account email, oldest first. */
export async function pendingDeletionRequests(db) {
  const list = await db.collection("deletionRequests").find({ status: "pending" }).sort({ requestedAt: 1 }).limit(200).toArray();
  const ids = list.map((r) => r.userId).filter((id) => ObjectId.isValid(id));
  const users = await db.collection("user").find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1, email: 1 } }).toArray();
  const by = new Map(users.map((u) => [String(u._id), u]));
  return list.map((r) => ({ userId: r.userId, name: by.get(r.userId)?.name || "", email: by.get(r.userId)?.email || "(account not found)", requestedAt: r.requestedAt.toISOString() }));
}

export async function audit(db, userId, action, details = {}, now = new Date()) {
  await db.collection("auditLog").insertOne({ at: now, actorId: String(userId), action, target: { type: "user", id: String(userId) }, details });
}
