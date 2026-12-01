import "server-only";
import { ObjectId } from "mongodb";
import { periodOf, periodRange } from "@/lib/shared/periods";
import { REGIONS } from "@/lib/shared/regions";
import { collegeTotalsFor, rankRows, studentStandings } from "./rankings";

export class CollegeError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The single college a faculty member may see, or null. */
export function facultyCollegeId(user) {
  return Array.isArray(user?.roles) && user.roles.includes("faculty") && user.facultyCollegeId ? String(user.facultyCollegeId) : null;
}

export async function setCollegeRegion(db, adminId, collegeId, region) {
  if (!ObjectId.isValid(collegeId)) throw new CollegeError(404, "not_found", "College not found.");
  if (!REGIONS.includes(region)) throw new CollegeError(400, "validation_failed", "Choose a region from the list.");
  const res = await db.collection("colleges").updateOne({ _id: new ObjectId(collegeId), status: "approved" }, { $set: { region, regionUpdatedAt: new Date() } });
  if (res.matchedCount !== 1) throw new CollegeError(404, "not_found", "College not found.");
  await db.collection("auditLog").insertOne({ at: new Date(), actorId: String(adminId), action: "college.region", target: { type: "college", id: new ObjectId(collegeId) }, details: { region } });
}

function rankOf(rows, collegeId) {
  const row = rows.find((r) => String(r.collegeId) === String(collegeId));
  return row ? { rank: row.rank, of: rows.length, points: row.points } : { rank: null, of: rows.length, points: 0 };
}

/** S20 overview for one college. Callers must pass the faculty member's own college id. */
export async function collegeOverview(db, collegeId, period = periodOf()) {
  if (!ObjectId.isValid(collegeId)) throw new CollegeError(404, "not_found", "College not found.");
  const college = await db.collection("colleges").findOne({ _id: new ObjectId(collegeId), status: "approved" }, { projection: { name: 1, region: 1 } });
  if (!college) throw new CollegeError(404, "not_found", "College not found.");
  const [start, end] = periodRange(period);

  const studentIds = (await db.collection("user").find({ collegeId: String(college._id) }, { projection: { _id: 1 } }).toArray()).map((u) => String(u._id));
  const [quizUsers, dsaUsers, hackRegs, totals, students] = await Promise.all([
    db.collection("quizAttempts").distinct("userId", { status: "submitted", submittedAt: { $gte: start, $lt: end }, userId: { $in: studentIds } }),
    db.collection("dsaSubmissions").distinct("userId", { createdAt: { $gte: start, $lt: end }, userId: { $in: studentIds } }),
    (async () => {
      const hacks = await db.collection("hackathons").find({ startsAt: { $lt: end }, endsAt: { $gte: start }, status: { $ne: "draft" } }, { projection: { _id: 1 } }).toArray();
      if (!hacks.length) return [];
      return db.collection("hackathonRegistrations").find({ hackathonId: { $in: hacks.map((h) => h._id) }, status: "approved", memberIds: { $in: studentIds } }, { projection: { memberIds: 1 } }).toArray();
    })(),
    collegeTotalsFor(db, period),
    studentStandings(db, { id: "", collegeId: String(college._id) }, { period, scope: "college", limit: 100 }),
  ]);
  const idSet = new Set(studentIds);
  const hackUsers = new Set(hackRegs.flatMap((r) => r.memberIds).filter((m) => idSet.has(m)));

  let regional = null;
  if (totals && college.region) {
    const regionIds = new Set((await db.collection("colleges").find({ status: "approved", region: college.region }, { projection: { _id: 1 } }).toArray()).map((c) => String(c._id)));
    regional = rankOf(rankRows(totals.filter((r) => regionIds.has(String(r.collegeId)))), college._id);
  }

  return {
    college: { id: String(college._id), name: college.name, region: college.region || null },
    period,
    live: period === periodOf(),
    published: Boolean(totals),
    registered: studentIds.length,
    india: totals ? rankOf(totals, college._id) : null,
    regional,
    participation: { quizzes: quizUsers.length, dsa: dsaUsers.length, hackathons: hackUsers.size },
    students: students.rows,
  };
}

export async function collegeRankTables(db, collegeId, period = periodOf()) {
  const college = await db.collection("colleges").findOne({ _id: new ObjectId(collegeId) }, { projection: { name: 1, region: 1 } });
  const totals = await collegeTotalsFor(db, period);
  if (!totals) return { published: false, india: [], regional: [], region: college?.region || null };
  let regional = [];
  if (college?.region) {
    const ids = new Set((await db.collection("colleges").find({ status: "approved", region: college.region }, { projection: { _id: 1 } }).toArray()).map((c) => String(c._id)));
    regional = rankRows(totals.filter((r) => ids.has(String(r.collegeId))));
  }
  return { published: true, india: totals, regional, region: college?.region || null };
}
