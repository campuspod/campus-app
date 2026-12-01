import "server-only";
import { ObjectId } from "mongodb";
import { escapeRegex } from "./profiles";
import { OPPORTUNITY_MODES, OPPORTUNITY_TYPES } from "@/lib/shared/opportunity-options";

/**
 * F20 student reads. Admins author postings through the shared CMS item
 * lifecycle (content-items.js, kind "opportunities").
 */

const LIST_LIMIT = 100;
const TYPES = new Set(OPPORTUNITY_TYPES.map((o) => o.value));
const MODES = new Set(OPPORTUNITY_MODES.map((o) => o.value));

function audiencesFor(user) {
  return ["all", ...(user?.collegeId ? [String(user.collegeId)] : [])];
}

/** Student-safe view: no authoring metadata. */
function view(doc, now) {
  return {
    id: String(doc._id),
    title: doc.title,
    organization: doc.organization,
    type: doc.type,
    workMode: doc.workMode,
    location: doc.location,
    compensation: doc.compensation || null,
    eligibility: doc.eligibility || null,
    description: doc.description,
    applyLink: doc.applyLink,
    sourceLink: doc.sourceLink,
    // F26 explicit eligibility rules (absent on older postings).
    minCgpa: doc.minCgpa ?? null,
    batches: doc.batches || [],
    branches: doc.branches || [],
    maxBacklogs: doc.maxBacklogs ?? null,
    startsAt: doc.startsAt.toISOString(),
    endsAt: doc.endsAt.toISOString(),
    closed: doc.endsAt <= now,
  };
}

/** Open postings this student can see, soonest deadline first. */
export async function openOpportunities(db, user, filters = {}, now = new Date()) {
  const query = {
    status: "published",
    audience: { $in: audiencesFor(user) },
    startsAt: { $lte: now },
    endsAt: { $gt: now },
  };
  if (TYPES.has(filters.type)) query.type = filters.type;
  if (MODES.has(filters.mode)) query.workMode = filters.mode;
  const q = typeof filters.q === "string" ? filters.q.trim().slice(0, 60) : "";
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    query.$or = [{ title: re }, { organization: re }];
  }
  const docs = await db.collection("opportunities").find(query).sort({ endsAt: 1, _id: 1 }).limit(LIST_LIMIT).toArray();
  return docs.map((d) => view(d, now));
}

/** One posting, if this student may see it (ended postings come back as closed); otherwise null. */
export async function getOpportunity(db, user, id, now = new Date()) {
  if (!ObjectId.isValid(id)) return null;
  const doc = await db.collection("opportunities").findOne({
    _id: new ObjectId(id),
    status: "published",
    audience: { $in: audiencesFor(user) },
    startsAt: { $lte: now },
  });
  return doc ? view(doc, now) : null;
}
