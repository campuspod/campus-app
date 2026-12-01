import "server-only";
import { ObjectId } from "mongodb";
import { isPublicEmailDomain } from "@/lib/shared/validators";

export const REQUEST_STATUSES = ["pending", "approved", "rejected"];

/** Typed failure that maps to an HTTP status in the route. */
export class DecisionError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Plain, serialisable view of a request for the UI. */
function view(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    website: doc.website,
    domain: doc.domain,
    status: doc.status,
    submittedAt: doc.submittedAt?.toISOString() ?? null,
    decidedAt: doc.decidedAt?.toISOString() ?? null,
    reason: doc.reason ?? null,
    collegeId: doc.collegeId ? String(doc.collegeId) : null,
  };
}

/** @param {import("mongodb").Db} db */
export async function listCollegeRequests(db, status, limit = 100) {
  const sort = status === "pending" ? { submittedAt: 1 } : { decidedAt: -1 };
  const docs = await db.collection("collegeRequests").find({ status }).sort(sort).limit(limit).toArray();
  const rows = docs.map(view);
  if (status === "approved") {
    const ids = docs.map((d) => d.collegeId).filter(Boolean);
    const colleges = await db.collection("colleges").find({ _id: { $in: ids } }, { projection: { region: 1 } }).toArray();
    const regions = new Map(colleges.map((c) => [String(c._id), c.region || null]));
    for (const r of rows) r.region = r.collegeId ? regions.get(r.collegeId) ?? null : null;
  }
  return rows;
}

/** Newest pending requests first, for the overview card. */
export async function latestPendingRequests(db, limit = 5) {
  const docs = await db
    .collection("collegeRequests")
    .find({ status: "pending" })
    .sort({ submittedAt: -1 })
    .limit(limit)
    .toArray();
  return docs.map(view);
}

/** @returns {Promise<{pending:number, approved:number, rejected:number}>} */
export async function countCollegeRequests(db) {
  const rows = await db
    .collection("collegeRequests")
    .aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }])
    .toArray();
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const r of rows) if (r._id in counts) counts[r._id] = r.n;
  return counts;
}

/**
 * Approve or reject a pending college request. Everything (college, request
 * state, audit entry) commits together or not at all.
 * @param {import("mongodb").MongoClient} client
 * @param {import("mongodb").Db} db
 * @param {{requestId:string, decision:"approve"|"reject", name?:string, reason?:string, actorId:string}} input
 * @returns {Promise<{status:"approved"|"rejected", collegeId?:string}>}
 */
export async function decideCollegeRequest(client, db, { requestId, decision, name, reason, actorId }) {
  if (!ObjectId.isValid(requestId)) throw new DecisionError(404, "not_found", "This request doesn't exist.");
  const _id = new ObjectId(requestId);
  const requests = db.collection("collegeRequests");
  const session = client.startSession();
  try {
    let outcome;
    await session.withTransaction(
      async () => {
        const now = new Date();
        const req = await requests.findOne({ _id }, { session });
        if (!req) throw new DecisionError(404, "not_found", "This request doesn't exist.");
        if (req.status !== "pending") {
          throw new DecisionError(409, "already_decided", `This request was already ${req.status}.`);
        }

        let collegeId = null;
        const finalName = (name || req.name).trim().replace(/\s+/g, " ");
        if (decision === "approve") {
          if (isPublicEmailDomain(req.domain)) {
            throw new DecisionError(422, "public_domain", "Personal email providers can't be approved as a college domain.");
          }
          const taken = await db
            .collection("colleges")
            .findOne({ status: "approved", domains: req.domain }, { session, projection: { _id: 1 } });
          if (taken) throw new DecisionError(409, "domain_taken", "Another approved college already uses this domain.");
          const inserted = await db.collection("colleges").insertOne(
            {
              name: finalName,
              website: req.website,
              domains: [req.domain],
              status: "approved",
              createdAt: now,
              approvedBy: actorId,
              requestId: _id,
            },
            { session },
          );
          collegeId = inserted.insertedId;
        }

        const status = decision === "approve" ? "approved" : "rejected";
        const updated = await requests.updateOne(
          { _id, status: "pending" },
          {
            $set: {
              status,
              decidedAt: now,
              decidedBy: actorId,
              ...(decision === "approve" ? { collegeId, name: finalName } : { reason: reason || null }),
            },
          },
          { session },
        );
        if (updated.matchedCount !== 1) {
          throw new DecisionError(409, "already_decided", "Another admin decided this request first.");
        }

        await db.collection("auditLog").insertOne(
          {
            at: now,
            actorId,
            action: decision === "approve" ? "college.approve" : "college.reject",
            target: { type: "collegeRequest", id: _id },
            details: {
              domain: req.domain,
              name: finalName,
              ...(collegeId ? { collegeId } : {}),
              ...(decision === "reject" && reason ? { reason } : {}),
            },
          },
          { session },
        );
        outcome = { status, ...(collegeId ? { collegeId: String(collegeId) } : {}) };
      },
      { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } },
    );
    return outcome;
  } catch (err) {
    if (err instanceof DecisionError) throw err;
    // Unique index on approved domains, or a write conflict with a concurrent decision.
    if (err?.code === 11000 || err?.code === 112 || err?.hasErrorLabel?.("TransientTransactionError")) {
      throw new DecisionError(409, "conflict", "This request or domain was just decided by someone else. Refresh to see it.");
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
