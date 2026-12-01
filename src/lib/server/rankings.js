import "server-only";
import { ObjectId } from "mongodb";
import { periodLabel, periodOf, periodRange } from "@/lib/shared/periods";
import { withTransaction } from "./cms";

export const QUIZ_POINTS_PER_CORRECT = 10;
export const DSA_POINTS = { easy: 20, medium: 40, hard: 80 };

export class RankingError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Assign ranks; equal totals share a rank (1, 1, 3). Rows must be sorted desc. */
export function rankRows(rows, key = "points") {
  let rank = 0;
  return rows.map((r, i) => {
    rank = i > 0 && r[key] === rows[i - 1][key] ? rank : i + 1;
    return { ...r, rank };
  });
}

/**
 * Live points for every student with a verified (approved) college in a period.
 * @returns {Promise<{userId, name, collegeId, collegeName, quiz, dsa, points}[]>} sorted, ranked (India)
 */
export async function computeStudentPoints(db, period) {
  const [start, end] = periodRange(period);
  const [quiz, firstAccepts] = await Promise.all([
    db
      .collection("quizAttempts")
      .aggregate([{ $match: { status: "submitted", submittedAt: { $gte: start, $lt: end } } }, { $group: { _id: "$userId", correct: { $sum: "$score" } } }])
      .toArray(),
    db
      .collection("dsaSubmissions")
      .aggregate([
        { $match: { kind: "submit", verdict: "accepted" } },
        { $group: { _id: { userId: "$userId", problemId: "$problemId" }, first: { $min: "$createdAt" } } },
        { $match: { first: { $gte: start, $lt: end } } },
      ])
      .toArray(),
  ]);
  const problemIds = [...new Set(firstAccepts.map((a) => String(a._id.problemId)))].map((id) => new ObjectId(id));
  const problems = await db.collection("dsaProblems").find({ _id: { $in: problemIds } }, { projection: { difficulty: 1 } }).toArray();
  const weight = new Map(problems.map((p) => [String(p._id), DSA_POINTS[p.difficulty] || 0]));

  const byUser = new Map();
  const row = (id) => byUser.get(id) || byUser.set(id, { userId: id, quiz: 0, dsa: 0 }).get(id);
  for (const q of quiz) row(String(q._id)).quiz += q.correct * QUIZ_POINTS_PER_CORRECT;
  for (const a of firstAccepts) row(String(a._id.userId)).dsa += weight.get(String(a._id.problemId)) || 0;

  const ids = [...byUser.keys()].filter((id) => ObjectId.isValid(id));
  const [users, profiles] = await Promise.all([
    db.collection("user").find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1, image: 1, collegeId: 1 } }).toArray(),
    db.collection("profiles").find({ _id: { $in: ids } }, { projection: { name: 1, program: 1, gradYear: 1 } }).toArray(),
  ]);
  const collegeIds = [...new Set(users.map((u) => String(u.collegeId || "")).filter((c) => ObjectId.isValid(c)))];
  const colleges = await db.collection("colleges").find({ _id: { $in: collegeIds.map((c) => new ObjectId(c)) }, status: "approved" }, { projection: { name: 1, city: 1 } }).toArray();
  const collegeMap = new Map(colleges.map((c) => [String(c._id), c]));
  const profileMap = new Map(profiles.map((p) => [p._id, p]));

  const rows = [];
  for (const u of users) {
    const cid = String(u.collegeId || "");
    const col = collegeMap.get(cid);
    if (!col) continue; // only verified college members are ranked
    const r = byUser.get(String(u._id));
    const points = r.quiz + r.dsa;
    if (!points) continue;
    const prof = profileMap.get(String(u._id));
    rows.push({
      userId: String(u._id),
      name: prof?.name || u.name || "Member",
      image: u.image || null,
      program: prof?.program || "",
      gradYear: prof?.gradYear ?? null,
      collegeId: cid,
      collegeName: col.name,
      collegeCity: col.city || "",
      quiz: r.quiz,
      dsa: r.dsa,
      points,
    });
  }
  rows.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  return rankRows(rows);
}

export function collegeTotals(studentRows) {
  const by = new Map();
  for (const r of studentRows) {
    const c = by.get(r.collegeId) || { collegeId: r.collegeId, name: r.collegeName, points: 0, students: 0 };
    c.points += r.points;
    c.students += 1;
    by.set(r.collegeId, c);
  }
  const rows = [...by.values()].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  return rankRows(rows);
}

async function snapshot(db, period, kind, scope) {
  return db.collection("rankingSnapshots").findOne({ period, kind, scope, status: "published" });
}

/**
 * Student standings for a viewer. The current period is live; past periods read
 * the published snapshot (or report that none was published).
 */
/** Region of a college, or null. */
export async function regionOf(db, collegeId) {
  if (!collegeId || !ObjectId.isValid(String(collegeId))) return null;
  return (await db.collection("colleges").findOne({ _id: new ObjectId(String(collegeId)) }, { projection: { region: 1 } }))?.region || null;
}

async function collegeIdsInRegion(db, region) {
  const docs = await db.collection("colleges").find({ status: "approved", region }, { projection: { _id: 1 } }).toArray();
  return new Set(docs.map((d) => String(d._id)));
}

/**
 * Student standings for a viewer. The current period is live; past periods read
 * the published snapshot (or report that none was published).
 * scope: "college" (viewer's college) | "region" (viewer's college region) | "india".
 */
export async function studentStandings(db, viewer, { period = periodOf(), scope = "india", limit = 50 } = {}) {
  const live = period === periodOf();
  let scopeKey = "india";
  let region = null;
  if (scope === "college" && viewer.collegeId) scopeKey = `college:${viewer.collegeId}`;
  if (scope === "region" && viewer.collegeId) {
    region = await regionOf(db, viewer.collegeId);
    if (region) scopeKey = `region:${region}`;
  }
  let rows;
  if (live) {
    const all = await computeStudentPoints(db, period);
    if (scopeKey === "india") rows = all;
    else if (region) {
      const ids = await collegeIdsInRegion(db, region);
      rows = rankRows(all.filter((r) => ids.has(r.collegeId)));
    } else rows = rankRows(all.filter((r) => r.collegeId === String(viewer.collegeId)));
  } else {
    const snap = await snapshot(db, period, "student", region ? "india" : scopeKey);
    if (!snap) return { period, live, published: false, scope: scopeKey, region, rows: [], me: null };
    if (region) {
      const ids = await collegeIdsInRegion(db, region);
      rows = rankRows(snap.rows.filter((r) => ids.has(r.collegeId)));
    } else rows = snap.rows;
  }
  const me = rows.find((r) => r.userId === String(viewer.id)) || null;
  return { period, live, published: !live, scope: scopeKey, region, rows: rows.slice(0, limit), me, total: rows.length };
}

/** All college totals for a period: live for the current month, else the snapshot (null if none). */
export async function collegeTotalsFor(db, period) {
  if (period === periodOf()) return collegeTotals(await computeStudentPoints(db, period));
  const snap = await snapshot(db, period, "college", "india");
  return snap ? snap.rows : null;
}

export async function collegeStandings(db, { period = periodOf(), limit = 50 } = {}) {
  if (period === periodOf()) {
    const rows = collegeTotals(await computeStudentPoints(db, period));
    return { period, live: true, published: false, rows: rows.slice(0, limit) };
  }
  const snap = await snapshot(db, period, "college", "india");
  return { period, live: false, published: Boolean(snap), rows: snap ? snap.rows.slice(0, limit) : [] };
}

/** Freeze a month: students (India + per college) and colleges (India). Once per month. */
export async function publishStandings(client, db, adminId, period) {
  if (period > periodOf()) throw new RankingError(422, "future", "That month hasn't started yet.");
  // BUG-E2E-RANK-01: freezing the running month would lock in partial standings, and the real
  // month-end standings could then never be published (409). Only finished months can be frozen.
  if (period === periodOf()) throw new RankingError(422, "month_not_over", "Standings can be published once the month is over (India time).");
  const exists = await db.collection("rankingSnapshots").findOne({ period, kind: "student", scope: "india" }, { projection: { _id: 1 } });
  if (exists) throw new RankingError(409, "already_published", "Standings for this month are already published.");
  const students = await computeStudentPoints(db, period);
  const strip = (r) => ({ rank: r.rank, userId: r.userId, name: r.name, collegeId: r.collegeId, collegeName: r.collegeName, quiz: r.quiz, dsa: r.dsa, points: r.points });
  const now = new Date();
  const label = periodLabel(period);
  const docs = [{ period, kind: "student", scope: "india", rows: students.map(strip) }];
  const byCollege = new Map();
  for (const r of students) (byCollege.get(r.collegeId) || byCollege.set(r.collegeId, []).get(r.collegeId)).push(r);
  for (const [cid, list] of byCollege) docs.push({ period, kind: "student", scope: `college:${cid}`, rows: rankRows(list).map(strip) });
  docs.push({ period, kind: "college", scope: "india", rows: collegeTotals(students).map(({ rank, collegeId, name, points, students: n }) => ({ rank, collegeId, name, points, students: n })) });
  try {
    await withTransaction(client, async (session) => {
      await db.collection("rankingSnapshots").insertMany(
        docs.map((d) => ({ ...d, status: "published", periodLabel: label, publishedAt: now, publishedBy: String(adminId) })),
        { session },
      );
      await db.collection("auditLog").insertOne({ at: now, actorId: String(adminId), action: "rankings.publish", target: { type: "period", id: period }, details: { students: students.length } }, { session });
    });
  } catch (e) {
    if (e?.code === 11000) throw new RankingError(409, "already_published", "Standings for this month are already published.");
    throw e;
  }
  return { students: students.length, colleges: docs[docs.length - 1].rows.length };
}

export async function collegeNameFor(db, collegeId) {
  if (!collegeId || !ObjectId.isValid(String(collegeId))) return null;
  return (await db.collection("colleges").findOne({ _id: new ObjectId(String(collegeId)) }, { projection: { name: 1 } }))?.name || null;
}

export async function publishedPeriods(db) {
  const periods = await db.collection("rankingSnapshots").distinct("period", { kind: "student", scope: "india", status: "published" });
  return periods.sort().reverse();
}

/** Real database counts shown on the Rankings summary card (never fabricated). */
export async function rankingPlatformStats(db) {
  const [students, colleges] = await Promise.all([
    db.collection("user").countDocuments({ collegeId: { $exists: true, $ne: null } }),
    db.collection("colleges").countDocuments({ status: "approved" }),
  ]);
  return { students, colleges, levels: 3 };
}
