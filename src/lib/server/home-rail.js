import "server-only";
import { ObjectId } from "mongodb";
import { periodOf } from "@/lib/shared/periods";
import { collegeTotals, computeStudentPoints, rankRows, regionOf } from "./rankings";

const WEEKLY_GOAL = 10;

async function loadRankings(db, user) {
  const period = periodOf();
  const all = await computeStudentPoints(db, period);
  const myCollegeId = user?.collegeId ? String(user.collegeId) : "";
  const collegeRows = myCollegeId ? rankRows(all.filter((r) => r.collegeId === myCollegeId)).slice(0, 3) : [];

  let regionRows = [];
  if (myCollegeId) {
    const region = await regionOf(db, myCollegeId);
    if (region) {
      const docs = await db.collection("colleges").find({ status: "approved", region }, { projection: { _id: 1 } }).toArray();
      const ids = new Set(docs.map((d) => String(d._id)));
      regionRows = rankRows(all.filter((r) => ids.has(r.collegeId))).slice(0, 3);
    }
  }

  return {
    college: collegeRows,
    region: regionRows,
    india: all.slice(0, 3),
    colleges: collegeTotals(all).slice(0, 3),
  };
}

async function loadEvents(db, userId, now) {
  const docs = await db
    .collection("events")
    .find(
      { status: "published", endsAt: { $gt: now } },
      { projection: { title: 1, category: 1, mode: 1, location: 1, startsAt: 1 } },
    )
    .sort({ startsAt: 1 })
    .limit(2)
    .toArray();
  if (!docs.length) return [];

  const regs = await db
    .collection("eventRegistrations")
    .find({ eventId: { $in: docs.map((d) => d._id) }, userId: String(userId), status: "registered" }, { projection: { eventId: 1 } })
    .toArray();
  const regSet = new Set(regs.map((r) => String(r.eventId)));

  return docs.map((e) => ({
    id: String(e._id),
    title: e.title,
    category: e.category || "event",
    mode: e.mode || "offline",
    location: e.location || (e.mode === "online" ? "Online" : "Campus"),
    startsAt: e.startsAt instanceof Date ? e.startsAt.toISOString() : String(e.startsAt),
    registered: regSet.has(String(e._id)),
  }));
}

async function loadActivity(db, userId, now) {
  const uid = String(userId);
  const since = new Date(now.getTime() - 7 * 86400000);
  const [dsaIds, quizzes, modules] = await Promise.all([
    db.collection("dsaSubmissions").distinct("problemId", { userId: uid, createdAt: { $gte: since } }),
    db.collection("quizAttempts").countDocuments({ userId: uid, status: "submitted", submittedAt: { $gte: since } }),
    db.collection("learningProgress").countDocuments({ userId: uid, completedAt: { $gte: since } }),
  ]);
  const dsa = dsaIds.length;
  const total = dsa + quizzes + modules;
  const pct = Math.min(100, Math.round((total / WEEKLY_GOAL) * 100));
  return { dsa, quizzes, modules, total, goal: WEEKLY_GOAL, pct };
}

/**
 * Right-rail data for /home: real live rankings, upcoming published events, and
 * the signed-in student's 7-day learning activity. Never returns fabricated entries.
 */
export async function loadHomeRail(db, user) {
  const now = new Date();
  const userId = String(user.id || (user._id instanceof ObjectId ? user._id : ""));
  const [rankings, events, activity] = await Promise.all([
    loadRankings(db, user).catch(() => ({ college: [], region: [], india: [], colleges: [] })),
    loadEvents(db, userId, now).catch(() => []),
    loadActivity(db, userId, now).catch(() => ({ dsa: 0, quizzes: 0, modules: 0, total: 0, goal: WEEKLY_GOAL, pct: 0 })),
  ]);
  return { rankings, events, activity };
}
