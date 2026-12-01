import "server-only";
import { periodOf } from "@/lib/shared/periods";
import { computeStudentPoints, RankingError } from "./rankings";
import { notify } from "./notifications";

const err = (s, c, m) => new RankingError(s, c, m);

export async function saveReward(db, period, values) {
  const existing = await db.collection("rewards").findOne({ _id: period }, { projection: { winner: 1 } });
  if (existing?.winner) throw err(409, "awarded", "This month's reward was already awarded and can't be edited.");
  await db.collection("rewards").updateOne(
    { _id: period },
    { $set: { ...values, updatedAt: new Date() }, $setOnInsert: { status: "draft", createdAt: new Date() } },
    { upsert: true },
  );
}

export async function publishReward(db, period) {
  const res = await db.collection("rewards").updateOne({ _id: period, status: "draft" }, { $set: { status: "published", publishedAt: new Date() } });
  if (res.matchedCount !== 1) throw err(409, "wrong_status", "Save the reward as a draft first, or it's already published.");
}

export async function listRewards(db, { publishedOnly = false } = {}) {
  const docs = await db.collection("rewards").find(publishedOnly ? { status: "published" } : {}).sort({ _id: -1 }).limit(36).toArray();
  return docs.map((d) => ({ period: d._id, title: d.title, description: d.description, eligibility: d.eligibility, status: d.status, winner: d.winner ? { name: d.winner.name, userId: d.winner.userId, points: d.winner.points } : null }));
}

export async function getReward(db, period) {
  const d = await db.collection("rewards").findOne({ _id: period });
  return d ? { period: d._id, title: d.title, description: d.description, eligibility: d.eligibility, status: d.status, winner: d.winner || null } : null;
}

/** A student is eligible with a verified college and a completed profile. */
async function eligibility(db, userIds) {
  const profiles = await db.collection("profiles").find({ _id: { $in: userIds }, completedAt: { $exists: true } }, { projection: { _id: 1 } }).toArray();
  return new Set(profiles.map((p) => p._id));
}

/** Top candidates for review: from the published snapshot if any, else live. */
export async function reviewCandidates(db, period, limit = 20) {
  const snap = await db.collection("rankingSnapshots").findOne({ period, kind: "student", scope: "india", status: "published" });
  const rows = (snap ? snap.rows : await computeStudentPoints(db, period)).slice(0, limit);
  const ok = await eligibility(db, rows.map((r) => r.userId));
  return { published: Boolean(snap), rows: rows.map((r) => ({ rank: r.rank, userId: r.userId, name: r.name, collegeName: r.collegeName, points: r.points, eligible: ok.has(r.userId) })) };
}

export async function awardWinner(db, adminId, period, userId) {
  const reward = await db.collection("rewards").findOne({ _id: period });
  if (!reward || reward.status !== "published") throw err(409, "no_reward", "Publish this month's reward first.");
  const snap = await db.collection("rankingSnapshots").findOne({ period, kind: "student", scope: "india", status: "published" });
  if (!snap) throw err(409, "not_published", "Publish this month's standings before awarding.");
  const row = snap.rows.find((r) => r.userId === String(userId));
  if (!row) throw err(400, "not_ranked", "That student isn't in this month's standings.");
  if (!(await eligibility(db, [row.userId])).has(row.userId)) throw err(422, "ineligible", "That student isn't eligible (verified college and completed profile required).");
  const winner = { userId: row.userId, name: row.name, points: row.points, rank: row.rank, awardedAt: new Date(), awardedBy: String(adminId) };
  const res = await db.collection("rewards").updateOne({ _id: period, winner: { $exists: false } }, { $set: { winner } });
  if (res.modifiedCount !== 1) throw err(409, "already_awarded", "This month's reward was already awarded.");
  await db.collection("auditLog").insertOne({ at: new Date(), actorId: String(adminId), action: "reward.award", target: { type: "reward", id: period }, details: { userId: row.userId, rank: row.rank, points: row.points } });
  await notify(db, { userId: row.userId, category: "reward", type: "reward_awarded", actorId: String(adminId), subject: reward.title, text: "— you won this month's reward. We'll contact you with next steps.", link: `/rewards?period=${period}`, refId: period });
  return winner;
}

/** Viewer's rank/points for a period (live for the current month, snapshot otherwise). */
export async function myRewardProgress(db, viewer, period = periodOf()) {
  let rows;
  if (period === periodOf()) rows = await computeStudentPoints(db, period);
  else {
    const snap = await db.collection("rankingSnapshots").findOne({ period, kind: "student", scope: "india", status: "published" });
    rows = snap ? snap.rows : [];
  }
  const me = rows.find((r) => r.userId === String(viewer.id));
  const top = rows[0]?.points || 0;
  return {
    rank: me?.rank ?? null,
    points: me?.points ?? 0,
    toFirst: me ? (me.rank === 1 ? 0 : top - me.points) : top ? top : null,
    ranked: rows.length,
    eligibleCollege: Boolean(viewer.collegeId),
  };
}

