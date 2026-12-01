import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { escapeRegex } from "./profiles";
import { withTransaction } from "./cms";
import { notify, notifyMany } from "./notifications";

export class HackathonError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const err = (status, code, message) => new HackathonError(status, code, message);
const NOT_FOUND = () => err(404, "not_found", "This hackathon doesn't exist.");
const FORBIDDEN = () => err(403, "forbidden", "You don't organize this hackathon.");

function oid(id, notFound = NOT_FOUND) {
  if (!ObjectId.isValid(id)) throw notFound();
  return new ObjectId(id);
}

const isAdmin = (user) => Array.isArray(user?.roles) && user.roles.includes("admin");
export const canOrganize = (user) => Array.isArray(user?.roles) && (user.roles.includes("organizer") || user.roles.includes("admin"));

/** Load a hackathon the user organizes (admins may manage any). */
async function organizedHackathon(db, user, id, session) {
  const h = await db.collection("hackathons").findOne({ _id: oid(id) }, { session });
  if (!h) throw NOT_FOUND();
  if (!h.organizerIds.includes(String(user.id)) && !isAdmin(user)) throw FORBIDDEN();
  return h;
}

function withIds(list, previous = []) {
  const prev = new Set(previous.map((x) => x.id));
  return list.map((x) => ({ ...x, id: x.id && prev.has(x.id) ? x.id : randomUUID() }));
}

// ---------------- organizer: create / edit / publish ----------------

export async function createHackathon(db, user, values) {
  if (!canOrganize(user)) throw err(403, "forbidden", "Only organizers can create hackathons.");
  const now = new Date();
  const doc = {
    ...values,
    titleLower: values.title.toLowerCase(),
    criteria: withIds(values.criteria),
    rounds: withIds(values.rounds).map((r) => ({ ...r, status: "upcoming" })),
    organizerIds: [String(user.id)],
    judgeIds: [],
    status: "draft",
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await db.collection("hackathons").insertOne(doc);
  return String(insertedId);
}

/** Drafts can change everything; once published only text and dates of upcoming rounds. */
export async function updateHackathon(db, user, id, version, values) {
  const h = await organizedHackathon(db, user, id);
  if (h.status === "archived") throw err(409, "archived", "This hackathon is archived.");
  let rounds;
  let criteria;
  if (h.status === "draft") {
    criteria = withIds(values.criteria, h.criteria);
    rounds = withIds(values.rounds, h.rounds).map((r) => ({ ...r, status: "upcoming" }));
  } else {
    const sameShape =
      values.criteria.length === h.criteria.length &&
      values.criteria.every((c, i) => c.id === h.criteria[i].id && c.max === h.criteria[i].max) &&
      values.rounds.length === h.rounds.length &&
      values.rounds.every((r, i) => r.id === h.rounds[i].id);
    if (!sameShape) throw err(409, "locked", "After publishing, rounds and scoring criteria can't be added, removed or re-weighted.");
    criteria = values.criteria.map((c, i) => ({ ...h.criteria[i], name: c.name }));
    rounds = values.rounds.map((r, i) => ({ ...h.rounds[i], name: r.name, brief: r.brief, dueAt: h.rounds[i].status === "upcoming" ? r.dueAt : h.rounds[i].dueAt }));
  }
  const res = await db.collection("hackathons").updateOne(
    { _id: h._id, version },
    {
      $set: {
        ...values,
        teamSize: h.status === "draft" ? values.teamSize : h.teamSize, // fixed once teams can register
        titleLower: values.title.toLowerCase(),
        criteria,
        rounds,
        updatedAt: new Date(),
      },
      $inc: { version: 1 },
    },
  );
  if (res.matchedCount !== 1) throw err(409, "stale", "Someone changed this hackathon since you opened it. Reload and try again.");
}

export async function setHackathonStatus(db, user, id, action) {
  const h = await organizedHackathon(db, user, id);
  const from = action === "publish" ? "draft" : { $ne: "archived" };
  if (action === "publish" && h.registrationClosesAt <= new Date()) {
    throw err(422, "dates_passed", "Registration close date has passed. Update the dates before publishing.");
  }
  const res = await db
    .collection("hackathons")
    .updateOne({ _id: h._id, status: from }, { $set: { status: action === "publish" ? "published" : "archived", updatedAt: new Date() }, $inc: { version: 1 } });
  if (res.matchedCount !== 1) throw err(409, "wrong_status", action === "publish" ? "Only drafts can be published." : "Already archived.");
}

/** upcoming → open → judging (one round open/judging at a time, in order). */
export async function moveRound(db, user, id, roundId, to) {
  const h = await organizedHackathon(db, user, id);
  if (h.status !== "published") throw err(409, "not_published", "Publish the hackathon first.");
  const idx = h.rounds.findIndex((r) => r.id === roundId);
  if (idx === -1) throw err(404, "not_found", "Round not found.");
  const from = to === "open" ? "upcoming" : "open";
  if (h.rounds[idx].status !== from) throw err(409, "wrong_status", `This round isn't ${from}.`);
  if (to === "open" && h.rounds.some((r, i) => i !== idx && (r.status === "open" || r.status === "judging"))) {
    throw err(409, "round_active", "Finish the active round before opening another.");
  }
  if (to === "open" && idx > 0 && h.rounds[idx - 1].status !== "published") {
    throw err(409, "out_of_order", "Publish the previous round's results first.");
  }
  if (to === "judging" && !h.judgeIds.length) throw err(409, "no_judges", "Assign at least one judge before judging starts.");
  const res = await db.collection("hackathons").updateOne(
    { _id: h._id, rounds: { $elemMatch: { id: roundId, status: from } } },
    { $set: { "rounds.$[r].status": to, updatedAt: new Date() }, $inc: { version: 1 } },
    { arrayFilters: [{ "r.id": roundId }] },
  );
  if (res.modifiedCount !== 1) throw err(409, "stale", "This round just changed. Reload to see it.");
}

export async function assignJudge(db, user, id, email) {
  const h = await organizedHackathon(db, user, id);
  const judge = await db.collection("user").findOne({ email }, { projection: { _id: 1 } });
  if (!judge) throw err(404, "no_account", "No account uses that email. Ask them to register first.");
  const judgeId = String(judge._id);
  if (await db.collection("hackathonEntrants").findOne({ hackathonId: h._id, userId: judgeId })) {
    throw err(409, "conflict_of_interest", "This person is on a registered team, so they can't judge this hackathon.");
  }
  const res = await db.collection("hackathons").updateOne({ _id: h._id }, { $addToSet: { judgeIds: judgeId }, $set: { updatedAt: new Date() } });
  if (res.modifiedCount === 1) {
    await notify(db, { userId: judgeId, category: "hackathon", type: "judge_assigned", actorId: String(user.id), subject: h.title, text: "added you as a judge.", link: "/judge", refId: String(h._id) });
  }
}

export async function removeJudge(db, user, id, judgeId) {
  const h = await organizedHackathon(db, user, id);
  if (h.rounds.some((r) => r.status === "judging")) throw err(409, "judging", "Judges can't be removed while a round is being judged.");
  await db.collection("hackathons").updateOne({ _id: h._id }, { $pull: { judgeIds: String(judgeId) }, $set: { updatedAt: new Date() } });
}

// ---------------- registration ----------------

export async function registerTeam(client, db, user, id, teamId) {
  const userId = String(user.id);
  const h = await db.collection("hackathons").findOne({ _id: oid(id) });
  if (!h || h.status !== "published") throw NOT_FOUND();
  if (h.registrationClosesAt <= new Date()) throw err(409, "registration_closed", "Registration has closed.");
  const team = await db.collection("teams").findOne({ _id: oid(teamId, () => err(404, "not_found", "Team not found.")) });
  if (!team) throw err(404, "not_found", "Team not found.");
  if (team.leadId !== userId) throw err(403, "forbidden", "Only the team lead can register the team.");
  if (team.status === "closed") throw err(409, "team_closed", "This team is closed.");
  const size = team.memberIds.length;
  if (size < h.teamSize.min || size > h.teamSize.max) {
    throw err(422, "team_size", `This hackathon needs ${h.teamSize.min}–${h.teamSize.max} members; your team has ${size}.`);
  }
  if (h.judgeIds.some((j) => team.memberIds.includes(j))) throw err(409, "conflict_of_interest", "A judge of this hackathon is on your team.");

  return withTransaction(client, async (session) => {
    const now = new Date();
    let regId;
    try {
      const { insertedId } = await db.collection("hackathonRegistrations").insertOne(
        { hackathonId: h._id, teamId: team._id, teamName: team.name, leadId: userId, memberIds: team.memberIds, status: "pending", createdAt: now },
        { session },
      );
      regId = insertedId;
      await db
        .collection("hackathonEntrants")
        .insertMany(team.memberIds.map((u) => ({ hackathonId: h._id, userId: u, registrationId: regId })), { session, ordered: true });
    } catch (e) {
      if (e?.code === 11000) {
        throw err(409, "already_registered", "This team, or one of its members, is already registered for this hackathon.");
      }
      throw e;
    }
    return String(regId);
  });
}

export async function decideRegistration(client, db, user, id, registrationId, approve) {
  const h = await organizedHackathon(db, user, id);
  const regId = oid(registrationId, () => err(404, "not_found", "Registration not found."));
  const result = await withTransaction(client, async (session) => {
    const reg = await db.collection("hackathonRegistrations").findOneAndUpdate(
      { _id: regId, hackathonId: h._id, status: "pending" },
      { $set: { status: approve ? "approved" : "rejected", decidedAt: new Date(), decidedBy: String(user.id) } },
      { session },
    );
    if (!reg) throw err(409, "already_decided", "This registration was already handled.");
    if (!approve) await db.collection("hackathonEntrants").deleteMany({ registrationId: regId }, { session });
    return { status: approve ? "approved" : "rejected", memberIds: reg.memberIds };
  });
  await notifyMany(db, result.memberIds, {
    category: "hackathon",
    type: approve ? "registration_approved" : "registration_rejected",
    actorId: String(user.id),
    subject: h.title,
    text: approve ? "approved your team's registration." : "didn't approve your team's registration.",
    link: approve ? "/hackathons/my" : `/hackathons/${h._id}`,
    refId: String(h._id),
  });
  return result.status;
}

// ---------------- submissions ----------------

export async function submitRound(db, user, id, { roundId, demoLink, deckLink, notes }) {
  const userId = String(user.id);
  if (!demoLink && !deckLink) throw err(400, "validation_failed", "Add a demo link or a deck link.");
  const h = await db.collection("hackathons").findOne({ _id: oid(id) });
  if (!h || h.status !== "published") throw NOT_FOUND();
  const round = h.rounds.find((r) => r.id === roundId);
  if (!round) throw err(404, "not_found", "Round not found.");
  if (round.status !== "open") throw err(409, "round_closed", "This round isn't accepting submissions.");
  if (round.dueAt <= new Date()) throw err(409, "past_due", "The deadline for this round has passed.");
  const reg = await db.collection("hackathonRegistrations").findOne({ hackathonId: h._id, memberIds: userId, status: "approved" });
  if (!reg) throw err(403, "forbidden", "Only members of an approved team can submit.");
  await db.collection("hackathonSubmissions").updateOne(
    { roundId, registrationId: reg._id },
    {
      $set: { hackathonId: h._id, demoLink: demoLink || "", deckLink: deckLink || "", notes: notes || "", submittedBy: userId, submittedAt: new Date() },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );
}

// ---------------- judging ----------------

/** Submissions in rounds currently being judged, for hackathons this judge is assigned to. */
export async function judgeAssignments(db, judgeId) {
  judgeId = String(judgeId);
  const hacks = await db.collection("hackathons").find({ judgeIds: judgeId, status: "published", "rounds.status": "judging" }).toArray();
  const out = [];
  for (const h of hacks) {
    for (const round of h.rounds.filter((r) => r.status === "judging")) {
      const subs = await db.collection("hackathonSubmissions").find({ hackathonId: h._id, roundId: round.id }).sort({ submittedAt: 1 }).toArray();
      const approved = await db
        .collection("hackathonRegistrations")
        .find({ _id: { $in: subs.map((s) => s.registrationId) }, status: "approved" }, { projection: { teamName: 1 } })
        .toArray();
      const regById = new Map(approved.map((r) => [String(r._id), r]));
      const evals = await db.collection("evaluations").find({ roundId: round.id, judgeId }).toArray();
      const evalByReg = new Map(evals.map((e) => [String(e.registrationId), e]));
      for (const s of subs) {
        const reg = regById.get(String(s.registrationId));
        if (!reg) continue;
        const e = evalByReg.get(String(s.registrationId));
        out.push({
          submissionId: String(s._id),
          hackathonId: String(h._id),
          hackathonTitle: h.title,
          roundId: round.id,
          roundName: round.name,
          roundIndex: h.rounds.indexOf(round) + 1,
          teamName: reg.teamName,
          demoLink: s.demoLink,
          deckLink: s.deckLink,
          notes: s.notes,
          criteria: h.criteria,
          evaluation: e ? { scores: e.scores, feedback: e.feedback, status: e.status } : null,
        });
      }
    }
  }
  return out;
}

export async function saveEvaluation(db, judgeId, { submissionId, scores, feedback, submit }) {
  judgeId = String(judgeId);
  const sub = await db.collection("hackathonSubmissions").findOne({ _id: oid(submissionId, () => err(404, "not_found", "Submission not found.")) });
  if (!sub) throw err(404, "not_found", "Submission not found.");
  const h = await db.collection("hackathons").findOne({ _id: sub.hackathonId });
  if (!h?.judgeIds.includes(judgeId)) throw err(403, "forbidden", "You aren't assigned to judge this hackathon.");
  const round = h.rounds.find((r) => r.id === sub.roundId);
  if (round?.status !== "judging") throw err(409, "not_judging", "This round isn't open for judging.");
  const reg = await db.collection("hackathonRegistrations").findOne({ _id: sub.registrationId, status: "approved" });
  if (!reg) throw err(404, "not_found", "Submission not found.");

  const clean = {};
  for (const c of h.criteria) {
    const v = scores[c.id];
    if (v === undefined) {
      if (submit) throw err(400, "validation_failed", `Score ${c.name} before submitting.`);
      continue;
    }
    if (!Number.isInteger(v) || v < 0 || v > c.max) throw err(400, "validation_failed", `${c.name} must be between 0 and ${c.max}.`);
    clean[c.id] = v;
  }
  if (Object.keys(scores).some((k) => !h.criteria.some((c) => c.id === k))) throw err(400, "validation_failed", "Unknown criterion.");

  const now = new Date();
  try {
    const res = await db.collection("evaluations").updateOne(
      { roundId: sub.roundId, registrationId: sub.registrationId, judgeId, status: { $ne: "submitted" } },
      {
        $set: { hackathonId: h._id, scores: clean, feedback: feedback || "", status: submit ? "submitted" : "draft", updatedAt: now, ...(submit ? { submittedAt: now } : {}) },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
    return { status: submit ? "submitted" : "draft", upserted: Boolean(res.upsertedId) };
  } catch (e) {
    // Upsert hit the unique key because a submitted evaluation exists.
    if (e?.code === 11000) throw err(409, "locked", "This evaluation was already submitted and can't be changed.");
    throw e;
  }
}

// ---------------- results ----------------

async function roundProgress(db, h, round) {
  const subs = await db.collection("hackathonSubmissions").find({ hackathonId: h._id, roundId: round.id }).toArray();
  const approved = await db
    .collection("hackathonRegistrations")
    .find({ _id: { $in: subs.map((s) => s.registrationId) }, status: "approved" }, { projection: { teamName: 1 } })
    .toArray();
  const approvedIds = new Set(approved.map((r) => String(r._id)));
  const evals = await db
    .collection("evaluations")
    .find({ roundId: round.id, status: "submitted", judgeId: { $in: h.judgeIds } })
    .toArray();
  const counted = evals.filter((e) => approvedIds.has(String(e.registrationId)));
  return { approved, counted, expected: approved.length * h.judgeIds.length };
}

/** Averages per criterion and total, ranked (ties share a rank). */
export function computeResults(criteria, approved, evaluations) {
  const rows = approved.map((reg) => {
    const mine = evaluations.filter((e) => String(e.registrationId) === String(reg._id));
    const breakdown = {};
    for (const c of criteria) {
      const vals = mine.map((e) => e.scores[c.id]).filter((v) => typeof v === "number");
      breakdown[c.id] = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0;
    }
    const total = Math.round(Object.values(breakdown).reduce((a, b) => a + b, 0) * 10) / 10;
    return { registrationId: String(reg._id), teamName: reg.teamName, total, breakdown, feedback: mine.map((e) => e.feedback).filter(Boolean) };
  });
  rows.sort((a, b) => b.total - a.total || a.teamName.localeCompare(b.teamName));
  let rank = 0;
  rows.forEach((r, i) => {
    rank = i > 0 && r.total === rows[i - 1].total ? rank : i + 1;
    r.rank = rank;
  });
  return rows;
}

export async function previewResults(db, user, id, roundId) {
  const h = await organizedHackathon(db, user, id);
  const round = h.rounds.find((r) => r.id === roundId);
  if (!round) throw err(404, "not_found", "Round not found.");
  const { approved, counted, expected } = await roundProgress(db, h, round);
  return { expected, submitted: counted.length, rows: computeResults(h.criteria, approved, counted) };
}

export async function publishResults(client, db, user, id, roundId) {
  const h = await organizedHackathon(db, user, id);
  const round = h.rounds.find((r) => r.id === roundId);
  if (!round) throw err(404, "not_found", "Round not found.");
  if (round.status !== "judging") throw err(409, "wrong_status", "Only a round in judging can be published.");
  const { approved, counted, expected } = await roundProgress(db, h, round);
  if (counted.length < expected) throw err(409, "incomplete", `Waiting for ${expected - counted.length} evaluation(s).`);
  const rows = computeResults(h.criteria, approved, counted);
  const results = {
    publishedAt: new Date(),
    standings: rows.map(({ registrationId, teamName, total, rank }) => ({ registrationId, teamName, total, rank })),
    breakdown: Object.fromEntries(rows.map((r) => [r.registrationId, r.breakdown])),
    feedback: Object.fromEntries(rows.map((r) => [r.registrationId, r.feedback])),
  };
  await withTransaction(client, async (session) => {
    const res = await db.collection("hackathons").updateOne(
      { _id: h._id, rounds: { $elemMatch: { id: roundId, status: "judging" } } },
      { $set: { "rounds.$[r].status": "published", "rounds.$[r].results": results, updatedAt: new Date() }, $inc: { version: 1 } },
      { session, arrayFilters: [{ "r.id": roundId }] },
    );
    if (res.modifiedCount !== 1) throw err(409, "stale", "This round just changed. Reload to see it.");
    await db.collection("auditLog").insertOne(
      { at: new Date(), actorId: String(user.id), action: "hackathon.publishResults", target: { type: "hackathon", id: h._id }, details: { roundId, teams: rows.length } },
      { session },
    );
  });
  const approvedRegs = await db.collection("hackathonRegistrations").find({ hackathonId: h._id, status: "approved" }, { projection: { memberIds: 1 } }).toArray();
  await notifyMany(db, approvedRegs.flatMap((r) => r.memberIds), {
    category: "hackathon",
    type: "results_published",
    actorId: String(user.id),
    subject: h.title,
    text: `${round.name} scores are published.`,
    link: `/hackathons/my?h=${h._id}`,
    refId: String(h._id),
  });
  return results;
}

// ---------------- reads ----------------

function summaryView(h) {
  return {
    id: String(h._id),
    title: h.title,
    summary: h.summary,
    location: h.location,
    mode: h.mode,
    teamSize: h.teamSize,
    registrationClosesAt: h.registrationClosesAt.toISOString(),
    startsAt: h.startsAt.toISOString(),
    endsAt: h.endsAt.toISOString(),
  };
}

export async function discoverHackathons(db, { q = "", mode = "", size = "" } = {}) {
  const filter = { status: "published", registrationClosesAt: { $gt: new Date() } };
  if (mode) filter.mode = mode;
  if (size === "solo") filter["teamSize.min"] = 1;
  if (size === "team") filter["teamSize.max"] = { $gte: 2 };
  const text = q.trim().slice(0, 60);
  if (text) {
    const rx = new RegExp(escapeRegex(text), "i");
    filter.$or = [{ title: rx }, { summary: rx }, { location: rx }];
  }
  const docs = await db.collection("hackathons").find(filter).sort({ registrationClosesAt: 1 }).limit(60).toArray();
  return docs.map(summaryView);
}

export async function getHackathonView(db, user, id) {
  if (!ObjectId.isValid(id)) return null;
  const h = await db.collection("hackathons").findOne({ _id: new ObjectId(id) });
  if (!h) return null;
  const userId = String(user.id);
  const manages = h.organizerIds.includes(userId) || isAdmin(user);
  if (h.status === "draft" && !manages) return null;
  const [entrant, ledTeams] = await Promise.all([
    db.collection("hackathonEntrants").findOne({ hackathonId: h._id, userId }),
    db.collection("teams").find({ leadId: userId, status: { $ne: "closed" } }, { projection: { name: 1, memberIds: 1 } }).toArray(),
  ]);
  const registration = entrant ? await db.collection("hackathonRegistrations").findOne({ _id: entrant.registrationId }) : null;
  return {
    ...summaryView(h),
    description: h.description,
    status: h.status,
    criteria: h.criteria,
    rounds: h.rounds.map(({ id: rid, name, brief, dueAt, status }) => ({ id: rid, name, brief, dueAt: dueAt.toISOString(), status })),
    manages,
    isJudge: h.judgeIds.includes(userId),
    registration: registration ? { id: String(registration._id), teamName: registration.teamName, status: registration.status } : null,
    eligibleTeams: ledTeams.map((t) => ({ id: String(t._id), name: t.name, size: t.memberIds.length })),
  };
}

/** S07 view for each hackathon the user is entered in (latest first). */
export async function myHackathons(db, userId) {
  userId = String(userId);
  const regs = await db
    .collection("hackathonRegistrations")
    .find({ memberIds: userId, status: { $in: ["pending", "approved"] } })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
  if (!regs.length) return [];
  const hacks = await db.collection("hackathons").find({ _id: { $in: regs.map((r) => r.hackathonId) } }).toArray();
  const hById = new Map(hacks.map((h) => [String(h._id), h]));
  const out = [];
  for (const reg of regs) {
    const h = hById.get(String(reg.hackathonId));
    if (!h) continue;
    const subs = await db.collection("hackathonSubmissions").find({ registrationId: reg._id }).toArray();
    const subByRound = new Map(subs.map((s) => [s.roundId, s]));
    const people = await db
      .collection("user")
      .find({ _id: { $in: reg.memberIds.filter((m) => ObjectId.isValid(m)).map((m) => new ObjectId(m)) } }, { projection: { name: 1, image: 1 } })
      .toArray();
    const latest = [...h.rounds].reverse().find((r) => r.status === "published");
    const current = h.rounds.find((r) => r.status === "open" || r.status === "judging") || h.rounds.find((r) => r.status === "upcoming") || null;
    const regId = String(reg._id);
    out.push({
      hackathonId: String(h._id),
      title: h.title,
      location: h.location,
      registration: { id: regId, status: reg.status, teamName: reg.teamName, teamId: String(reg.teamId), leadId: reg.leadId },
      team: reg.memberIds.map((m) => {
        const p = people.find((u) => String(u._id) === m);
        return { id: m, name: p?.name || "Member", image: p?.image || null, lead: m === reg.leadId };
      }),
      criteria: h.criteria,
      rounds: h.rounds.map((r) => {
        const s = subByRound.get(r.id);
        return {
          id: r.id,
          name: r.name,
          brief: r.brief,
          dueAt: r.dueAt.toISOString(),
          status: r.status,
          submission: s ? { demoLink: s.demoLink, deckLink: s.deckLink, notes: s.notes, submittedAt: s.submittedAt.toISOString() } : null,
        };
      }),
      currentRoundId: current?.id || null,
      scores: latest
        ? {
            roundName: latest.name,
            roundIndex: h.rounds.indexOf(latest) + 1,
            standings: latest.results.standings,
            mine: latest.results.breakdown[regId] || null,
            feedback: latest.results.feedback[regId] || [],
          }
        : null,
    });
  }
  return out;
}

export async function organizerHackathons(db, user) {
  const filter = isAdmin(user) ? {} : { organizerIds: String(user.id) };
  const docs = await db.collection("hackathons").find(filter, { projection: { title: 1, status: 1, registrationClosesAt: 1 } }).sort({ createdAt: -1 }).limit(100).toArray();
  return docs.map((d) => ({ id: String(d._id), title: d.title, status: d.status }));
}

/** S17 dashboard data for one hackathon the user organizes. */
export async function organizerDashboard(db, user, id) {
  const h = await organizedHackathon(db, user, id);
  const active = h.rounds.find((r) => r.status === "judging") || h.rounds.find((r) => r.status === "open") || null;
  const [regs, judges] = await Promise.all([
    db.collection("hackathonRegistrations").find({ hackathonId: h._id }).sort({ createdAt: 1 }).toArray(),
    db.collection("user").find({ _id: { $in: h.judgeIds.map((j) => new ObjectId(j)) } }, { projection: { name: 1, email: 1 } }).toArray(),
  ]);
  let progress = null;
  let perJudge = new Map();
  if (active) {
    const { approved, counted, expected } = await roundProgress(db, h, active);
    progress = { roundId: active.id, roundName: active.name, roundIndex: h.rounds.indexOf(active) + 1, status: active.status, submitted: counted.length, expected, submissions: approved.length };
    for (const e of counted) perJudge.set(e.judgeId, (perJudge.get(e.judgeId) || 0) + 1);
  }
  return {
    id: String(h._id),
    version: h.version,
    title: h.title,
    status: h.status,
    rounds: h.rounds.map(({ id: rid, name, dueAt, status }) => ({ id: rid, name, dueAt: dueAt.toISOString(), status })),
    progress,
    judges: judges.map((j) => ({ id: String(j._id), name: j.name || j.email, email: j.email, done: perJudge.get(String(j._id)) || 0, total: progress?.submissions || 0 })),
    registrations: regs.map((r) => ({ id: String(r._id), teamName: r.teamName, members: r.memberIds.length, status: r.status, teamId: String(r.teamId) })),
  };
}

export async function getHackathonForEdit(db, user, id) {
  const h = await organizedHackathon(db, user, id);
  const iso = (d) => d.toISOString();
  return {
    id: String(h._id),
    version: h.version,
    status: h.status,
    values: {
      title: h.title,
      summary: h.summary,
      description: h.description || "",
      location: h.location,
      mode: h.mode,
      teamSize: { min: String(h.teamSize.min), max: String(h.teamSize.max) },
      registrationClosesAt: iso(h.registrationClosesAt),
      startsAt: iso(h.startsAt),
      endsAt: iso(h.endsAt),
      criteria: h.criteria.map((c) => ({ id: c.id, name: c.name, max: String(c.max) })),
      rounds: h.rounds.map((r) => ({ id: r.id, name: r.name, brief: r.brief || "", dueAt: iso(r.dueAt) })),
    },
  };
}
