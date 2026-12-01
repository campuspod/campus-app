import "server-only";
import { ObjectId } from "mongodb";
import { itemValueSchemas } from "./schemas";
import { withTransaction } from "./cms";
import { csvObjects } from "@/lib/shared/csv";
import { suppress, suppressOne } from "@/lib/shared/suppression";
import { APPLICATION_STAGES } from "@/lib/shared/opportunity-options";

/**
 * F28 placement office (kit "TPO" = Campus Pod faculty, one college). Every export takes the
 * faculty member's OWN collegeId (from facultyCollegeId(user)); nothing here crosses colleges.
 * Cohort numbers are aggregates with small-cell suppression; individual rows appear only for
 * verification requests the student made.
 */
export class PlacementError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const err = (s, c, m) => new PlacementError(s, c, m);
export const MAX_ROWS = 200;
export const MAX_BYTES = 200_000;
export const CSV_COLUMNS = [
  "external_id",
  "title",
  "organization",
  "type",
  "work_mode",
  "location",
  "apply_link",
  "source_link",
  "apply_by",
  "description",
  "compensation",
  "eligibility_text",
  "min_cgpa",
  "batches",
  "branches",
  "max_backlogs",
];
const REQUIRED = CSV_COLUMNS.slice(0, 10);

/** "2026-12-20" → 23:59 IST; "2026-12-20 17:00" → that time IST; ISO with offset accepted. */
export function parseApplyBy(v) {
  const s = String(v || "").trim();
  let m = /^(\d{4}-\d{2}-\d{2})$/.exec(s);
  if (m) return new Date(`${m[1]}T23:59:00+05:30`);
  m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/.exec(s);
  if (m) return new Date(`${m[1]}T${m[2]}:00+05:30`);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(s)) return new Date(s);
  return null;
}

const issuePath = (i) => (i.path || []).filter((p) => p !== "values").join(".") || "row";

/** Dry run: validate every row with the admin opportunity rules, scoped to this college. */
export async function previewDrives(db, collegeId, csv, now = new Date()) {
  if (!ObjectId.isValid(collegeId)) throw err(404, "not_found", "College not found.");
  if (String(csv || "").length > MAX_BYTES) throw err(400, "too_large", "That file is too large. Split it into imports of up to 200 rows.");
  let parsed;
  try {
    parsed = csvObjects(csv);
  } catch {
    throw err(400, "bad_csv", "The CSV has an unclosed quote. Check the file and try again.");
  }
  const missing = REQUIRED.filter((c) => !parsed.keys.includes(c));
  if (missing.length) throw err(400, "bad_header", `Missing columns: ${missing.join(", ")}.`);
  if (!parsed.rows.length) throw err(400, "empty", "The CSV has no rows under the header.");
  if (parsed.rows.length > MAX_ROWS) throw err(400, "too_many_rows", `Import at most ${MAX_ROWS} rows at a time.`);

  const ids = parsed.rows.map((r) => r.external_id);
  const existing = new Set(
    (await db.collection("opportunities").find({ audience: String(collegeId), externalId: { $in: ids.filter(Boolean) } }, { projection: { externalId: 1 } }).toArray()).map((d) => d.externalId),
  );
  const seen = new Set();
  const rows = parsed.rows.map((r, i) => {
    const errors = [];
    const ext = r.external_id;
    if (!/^[A-Za-z0-9._-]{1,60}$/.test(ext || "")) errors.push("external_id: use 1–60 letters, digits, dot, dash or underscore.");
    let duplicate = null;
    if (ext && existing.has(ext)) duplicate = "already imported";
    else if (ext && seen.has(ext)) duplicate = "repeated in this file";
    if (ext) seen.add(ext);
    if (duplicate) errors.push(`external_id ${ext}: ${duplicate}.`);
    const endsAt = parseApplyBy(r.apply_by);
    if (!endsAt) errors.push("apply_by: use 2026-12-20 or 2026-12-20 17:00 (India time).");
    else if (endsAt <= now) errors.push("apply_by: this date has already passed.");
    const candidate = {
      title: r.title,
      organization: r.organization,
      type: r.type.toLowerCase(),
      workMode: r.work_mode.toLowerCase(),
      location: r.location,
      compensation: r.compensation || undefined,
      eligibility: r.eligibility_text || undefined,
      description: r.description,
      applyLink: r.apply_link,
      sourceLink: r.source_link,
      minCgpa: r.min_cgpa || "",
      batches: r.batches || "",
      branches: r.branches || "",
      maxBacklogs: r.max_backlogs || "",
      audience: String(collegeId),
      startsAt: now.toISOString(),
      endsAt: endsAt && endsAt > now ? endsAt.toISOString() : new Date(now.getTime() + 60_000).toISOString(),
    };
    const res = itemValueSchemas.opportunities.safeParse(candidate);
    if (!res.success) for (const issue of res.error.issues) errors.push(`${issuePath(issue)}: ${issue.message}`);
    return { line: i + 2, externalId: ext || "", title: r.title || "", duplicate, errors, values: res.success && !errors.length ? res.data : null };
  });
  return { rows, ok: rows.every((r) => !r.errors.length), count: rows.length };
}

/** All-or-nothing import, published for this college only, audited. */
export async function importDrives(client, db, facultyId, collegeId, csv, now = new Date()) {
  const preview = await previewDrives(db, collegeId, csv, now);
  if (!preview.ok) throw Object.assign(err(400, "invalid_rows", "Some rows have errors. Fix them and preview again; nothing was imported."), { preview });
  const importId = new ObjectId();
  const docs = preview.rows.map((r) => ({
    ...r.values,
    externalId: r.externalId,
    importId,
    source: "college_csv",
    status: "published",
    version: 1,
    createdBy: String(facultyId),
    createdAt: now,
    updatedBy: String(facultyId),
    updatedAt: now,
    publishedAt: now,
  }));
  await withTransaction(client, async (session) => {
    await db.collection("opportunities").insertMany(docs, { session });
    await db.collection("auditLog").insertOne(
      { at: now, actorId: String(facultyId), action: "college.drives_import", target: { type: "college", id: new ObjectId(collegeId) }, details: { count: docs.length, importId: String(importId) } },
      { session },
    );
  });
  return { imported: docs.length, importId: String(importId) };
}

async function collegeStudentIds(db, collegeId) {
  return (await db.collection("user").find({ collegeId: String(collegeId) }, { projection: { _id: 1 } }).toArray()).map((u) => String(u._id));
}

/** Stage funnel for this college's students; small cells suppressed. */
export async function cohortFunnel(db, collegeId) {
  const ids = await collegeStudentIds(db, collegeId);
  const rows = ids.length
    ? await db
        .collection("applications")
        .aggregate([
          { $match: { userId: { $in: ids } } },
          { $group: { _id: "$stage", total: { $sum: 1 }, verified: { $sum: { $cond: [{ $eq: ["$verification.status", "verified"] }, 1, 0] } } } },
        ])
        .toArray()
    : [];
  const by = new Map(rows.map((r) => [r._id, r]));
  const totals = Object.fromEntries(APPLICATION_STAGES.map((s) => [s.value, by.get(s.value)?.total || 0]));
  const verified = Object.fromEntries(APPLICATION_STAGES.map((s) => [s.value, by.get(s.value)?.verified || 0]));
  const tracking = ids.length ? (await db.collection("applications").distinct("userId", { userId: { $in: ids } })).length : 0;
  return {
    students: ids.length,
    tracking: suppressOne(tracking),
    stages: APPLICATION_STAGES.map((s) => ({ value: s.value, label: s.label })),
    totals: suppress(totals),
    verified: suppress(verified),
  };
}

/** Drives visible to this college closing in the next 14 days, with suppressed tracking counts. */
export async function upcomingDeadlines(db, collegeId, now = new Date()) {
  const soon = new Date(now.getTime() + 14 * 86_400_000);
  const list = await db
    .collection("opportunities")
    .find({ status: "published", audience: { $in: ["all", String(collegeId)] }, startsAt: { $lte: now }, endsAt: { $gt: now, $lte: soon } }, { projection: { title: 1, organization: 1, endsAt: 1, audience: 1 } })
    .sort({ endsAt: 1 })
    .limit(50)
    .toArray();
  if (!list.length) return [];
  const ids = await collegeStudentIds(db, collegeId);
  const counts = new Map(
    (
      await db
        .collection("applications")
        .aggregate([{ $match: { opportunityId: { $in: list.map((o) => o._id) }, userId: { $in: ids } } }, { $group: { _id: "$opportunityId", n: { $sum: 1 } } }])
        .toArray()
    ).map((r) => [String(r._id), r.n]),
  );
  return list.map((o) => ({ id: String(o._id), title: o.title, organization: o.organization, endsAt: o.endsAt.toISOString(), collegeOnly: o.audience !== "all", tracking: suppressOne(counts.get(String(o._id)) || 0) }));
}

const stageLabel = (v) => APPLICATION_STAGES.find((s) => s.value === v)?.label || v;

/** Requests the college's own students made; oldest first. */
export async function verificationQueue(db, collegeId) {
  const ids = await collegeStudentIds(db, collegeId);
  if (!ids.length) return [];
  const apps = await db.collection("applications").find({ userId: { $in: ids }, "verification.status": "requested" }).sort({ "verification.requestedAt": 1 }).limit(100).toArray();
  if (!apps.length) return [];
  const [users, opps] = await Promise.all([
    db.collection("user").find({ _id: { $in: apps.map((a) => new ObjectId(a.userId)) } }, { projection: { name: 1 } }).toArray(),
    db.collection("opportunities").find({ _id: { $in: apps.map((a) => a.opportunityId) } }, { projection: { title: 1, organization: 1 } }).toArray(),
  ]);
  const uName = new Map(users.map((u) => [String(u._id), u.name || "Student"]));
  const oBy = new Map(opps.map((o) => [String(o._id), o]));
  return apps.map((a) => ({
    id: String(a._id),
    student: uName.get(a.userId) || "Student",
    title: oBy.get(String(a.opportunityId))?.title || "Removed posting",
    organization: oBy.get(String(a.opportunityId))?.organization || "",
    stage: a.stage,
    stageLabel: stageLabel(a.stage),
    requestedAt: a.verification.requestedAt.toISOString(),
  }));
}

/** Verify or decline one requested application of THIS college's student. */
export async function decideVerification(db, facultyId, collegeId, { applicationId, decision, note }, now = new Date()) {
  if (!ObjectId.isValid(applicationId)) throw err(404, "not_found", "That request doesn't exist.");
  const app = await db.collection("applications").findOne({ _id: new ObjectId(applicationId) });
  if (!app || !ObjectId.isValid(app.userId)) throw err(404, "not_found", "That request doesn't exist.");
  const student = await db.collection("user").findOne({ _id: new ObjectId(app.userId), collegeId: String(collegeId) }, { projection: { _id: 1 } });
  if (!student) throw err(404, "not_found", "That request doesn't exist.");
  const status = decision === "verify" ? "verified" : "declined";
  const res = await db.collection("applications").updateOne(
    { _id: app._id, stage: app.stage, "verification.status": "requested" },
    { $set: { verification: { status, stage: app.stage, by: String(facultyId), at: now, note, requestedAt: app.verification?.requestedAt || null } } },
  );
  if (res.matchedCount !== 1) throw err(409, "not_requested", "This request was already handled or the student changed the stage.");
  await db.collection("auditLog").insertOne({ at: now, actorId: String(facultyId), action: `application.${decision}`, target: { type: "application", id: app._id }, details: { stage: app.stage } });
  return { status };
}
