import "server-only";
import { ObjectId } from "mongodb";
import { getOpportunity } from "./opportunities";
import { nextStage, stageChangeNeedsReason, APPLICATION_STAGES } from "@/lib/shared/opportunity-options";

/**
 * F26: the student's self-reported eligibility details and application tracking.
 * Owner-only by query. Students can never set "verified" — only a placement officer can (F28);
 * any student change resets verification to self-reported. History is append-only.
 */
export class ApplicationError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const err = (s, c, m) => new ApplicationError(s, c, m);
const details = (db) => db.collection("studentEligibility");
const apps = (db) => db.collection("applications");
const stageLabel = (v) => APPLICATION_STAGES.find((s) => s.value === v)?.label || v;
const VERIFIABLE = new Set(["applied", "oa", "interview", "offer", "accepted", "rejected"]);

export async function getDetails(db, userId) {
  const d = await details(db).findOne({ userId: String(userId) });
  return { cgpa: d?.cgpa ?? null, batch: d?.batch ?? null, branch: d?.branch ?? null, backlogs: d?.backlogs ?? null };
}

export async function saveDetails(db, userId, values, now = new Date()) {
  userId = String(userId);
  await details(db).updateOne({ userId }, { $set: { ...values, updatedAt: now }, $setOnInsert: { userId } }, { upsert: true });
  return getDetails(db, userId);
}

function appView(a) {
  return {
    opportunityId: String(a.opportunityId),
    stage: a.stage,
    stageLabel: stageLabel(a.stage),
    next: nextStage(a.stage),
    verified: a.verification?.status === "verified",
    verification: { status: a.verification?.status || "self_reported", note: a.verification?.status === "declined" ? a.verification.note || "" : "" },
    canRequest: VERIFIABLE.has(a.stage) && (a.verification?.status || "self_reported") === "self_reported",
    history: (a.history || []).map((h) => ({ from: h.from, to: h.to, reason: h.reason || "", at: h.at.toISOString(), by: h.by })),
    updatedAt: a.updatedAt.toISOString(),
  };
}

export async function getApplication(db, userId, opportunityId) {
  if (!ObjectId.isValid(opportunityId)) return null;
  const a = await apps(db).findOne({ userId: String(userId), opportunityId: new ObjectId(opportunityId) });
  return a ? appView(a) : null;
}

/** Move (or start) tracking. The opportunity must be visible to this student. */
export async function trackApplication(db, user, { opportunityId, stage, reason = "" }, now = new Date()) {
  const userId = String(user.id);
  const opp = await getOpportunity(db, user, opportunityId, now);
  if (!opp) throw err(404, "not_found", "That opportunity isn't available.");
  const _oid = new ObjectId(opportunityId);
  const cur = await apps(db).findOne({ userId, opportunityId: _oid });
  const from = cur?.stage || null;
  if (from === stage) throw err(409, "no_change", `It's already at “${stageLabel(stage)}”.`);
  if (stageChangeNeedsReason(from, stage) && reason.trim().length < 3) {
    throw err(400, "reason_required", "Add a short reason when skipping a stage, going back or changing a final stage.");
  }
  const entry = { from, to: stage, reason: reason.trim(), at: now, by: "student" };
  const res = await apps(db).findOneAndUpdate(
    { userId, opportunityId: _oid, ...(cur ? { stage: from } : {}) },
    {
      $set: { stage, updatedAt: now, verification: { status: "self_reported" } },
      $push: { history: entry },
      $setOnInsert: { userId, opportunityId: _oid, createdAt: now },
    },
    { upsert: !cur, returnDocument: "after" },
  ).catch((e) => {
    if (e?.code === 11000) return null;
    throw e;
  });
  if (!res) throw err(409, "conflict", "This application changed in another tab. Reload and try again.");
  return appView(res);
}

/** The student's tracked applications with posting titles (only postings they can still see). */
export async function myApplications(db, user, now = new Date()) {
  const userId = String(user.id);
  const list = await apps(db).find({ userId }).sort({ updatedAt: -1 }).limit(100).toArray();
  if (!list.length) return [];
  const opps = await Promise.all(list.map((a) => getOpportunity(db, user, String(a.opportunityId), now)));
  return list
    .map((a, i) => (opps[i] ? { ...appView(a), title: opps[i].title, organization: opps[i].organization, closed: opps[i].closed, endsAt: opps[i].endsAt } : null))
    .filter(Boolean);
}

/** F28: ask the student's own college placement office to verify the current stage. */
export async function requestVerification(db, user, opportunityId, now = new Date()) {
  const userId = String(user.id);
  if (!user.collegeId) throw err(409, "no_college", "Join your college on Campus Pod first; only its placement office can verify.");
  if (!ObjectId.isValid(opportunityId)) throw err(404, "not_found", "Track this application first.");
  const cur = await apps(db).findOne({ userId, opportunityId: new ObjectId(opportunityId) });
  if (!cur) throw err(404, "not_found", "Track this application first.");
  if (!VERIFIABLE.has(cur.stage)) throw err(409, "not_verifiable", "Verification is available from the Applied stage onwards.");
  const res = await apps(db).findOneAndUpdate(
    { _id: cur._id, stage: cur.stage, "verification.status": { $in: ["self_reported", null] } },
    { $set: { verification: { status: "requested", requestedAt: now } } },
    { returnDocument: "after" },
  );
  if (!res) throw err(409, "already_requested", "Verification was already requested or decided for this stage.");
  return appView(res);
}
