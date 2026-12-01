import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { TEAM_LIMITS as TL } from "@/lib/shared/team-options";
import { escapeRegex } from "./profiles";
import { withTransaction } from "./cms";
import { displayName, notify } from "./notifications";

export class TeamError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const NOT_FOUND = () => new TeamError(404, "not_found", "This team doesn't exist.");
const LEAD_ONLY = () => new TeamError(403, "forbidden", "Only the team lead can do that.");

function toId(id) {
  if (!ObjectId.isValid(id)) throw NOT_FOUND();
  return new ObjectId(id);
}

function normaliseRoles(roles, previous = []) {
  const prevIds = new Set(previous.map((r) => r.id));
  return roles.map((r) => ({
    id: r.id && prevIds.has(r.id) ? r.id : randomUUID(),
    title: r.title,
    skills: r.skills,
    skillsLower: r.skills.map((s) => s.toLowerCase()),
    openings: r.openings,
    contribution: r.contribution || "",
  }));
}

async function requireProfile(db, userId) {
  const p = await db.collection("profiles").findOne({ _id: String(userId) }, { projection: { completedAt: 1 } });
  if (!p?.completedAt) throw new TeamError(409, "profile_required", "Set up your profile first so the team can see who you are.");
}

export async function createTeam(db, user, values) {
  await requireProfile(db, user.id);
  const now = new Date();
  const userId = String(user.id);
  const doc = {
    ...values,
    nameLower: values.name.toLowerCase(),
    roles: normaliseRoles(values.roles),
    members: [{ userId, roleTitle: "Team lead", lead: true, joinedAt: now }],
    memberIds: [userId],
    leadId: userId,
    collegeId: user.collegeId ? String(user.collegeId) : null,
    createdAt: now,
    updatedAt: now,
    version: 1,
  };
  const { insertedId } = await db.collection("teams").insertOne(doc);
  return String(insertedId);
}

export async function updateTeam(db, actorId, id, version, values) {
  const _id = toId(id);
  const current = await db.collection("teams").findOne({ _id }, { projection: { leadId: 1, roles: 1, status: 1, version: 1 } });
  if (!current) throw NOT_FOUND();
  if (current.leadId !== String(actorId)) throw LEAD_ONLY();
  if (current.status === "closed") throw new TeamError(409, "closed", "This team is closed.");
  const res = await db.collection("teams").updateOne(
    { _id, version, leadId: String(actorId) },
    {
      $set: { ...values, nameLower: values.name.toLowerCase(), roles: normaliseRoles(values.roles, current.roles), updatedAt: new Date() },
      $inc: { version: 1 },
    },
  );
  if (res.matchedCount !== 1) {
    throw new TeamError(409, "stale", "This team changed since you opened it (maybe a request was accepted). Reload and try again.");
  }
}

export async function setTeamStatus(db, actorId, id, action) {
  const _id = toId(id);
  const filter = action === "close" ? { _id, leadId: String(actorId), status: { $ne: "closed" } } : { _id, leadId: String(actorId), status: "closed" };
  const res = await db.collection("teams").updateOne(filter, {
    $set: { status: action === "close" ? "closed" : "paused", updatedAt: new Date() },
    $inc: { version: 1 },
  });
  if (res.matchedCount === 1) {
    if (action === "close") {
      await db.collection("teamRequests").updateMany(
        { teamId: _id, status: "pending" },
        { $set: { status: "declined", decidedAt: new Date(), decidedBy: String(actorId), reason: "team_closed" } },
      );
    }
    return;
  }
  const team = await db.collection("teams").findOne({ _id }, { projection: { leadId: 1 } });
  if (!team) throw NOT_FOUND();
  if (team.leadId !== String(actorId)) throw LEAD_ONLY();
  throw new TeamError(409, "wrong_status", action === "close" ? "This team is already closed." : "This team isn't closed.");
}

// ---------- reads ----------

async function peopleById(db, ids) {
  const unique = [...new Set(ids.map(String))];
  const oids = unique.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  const [users, profiles] = await Promise.all([
    db.collection("user").find({ _id: { $in: oids } }, { projection: { name: 1, image: 1 } }).toArray(),
    db.collection("profiles").find({ _id: { $in: unique } }, { projection: { name: 1, program: 1, gradYear: 1 } }).toArray(),
  ]);
  const pById = new Map(profiles.map((p) => [p._id, p]));
  return new Map(
    users.map((u) => {
      const id = String(u._id);
      const p = pById.get(id);
      return [id, { id, name: p?.name || u.name || "Member", image: u.image || null, program: p?.program || "", gradYear: p?.gradYear ?? null }];
    }),
  );
}

function cardView(team, people) {
  return {
    id: String(team._id),
    name: team.name,
    type: team.type,
    summary: team.summary,
    workMode: team.workMode,
    commitment: team.commitment,
    status: team.status,
    roles: team.roles.map(({ id, title, skills, openings, contribution }) => ({ id, title, skills, openings, contribution })),
    members: team.members.slice(0, 3).map((m) => people.get(m.userId)).filter(Boolean),
    memberCount: team.members.length,
  };
}

export async function discoverTeams(db, viewerId, { q = "", type = "", workMode = "", skill = "" } = {}, limit = 50) {
  const filter = { status: "recruiting", "roles.openings": { $gte: 1 } };
  if (type) filter.type = type;
  if (workMode) filter.workMode = workMode;
  if (skill) filter["roles.skillsLower"] = skill.toLowerCase();
  const text = q.trim().slice(0, 60);
  if (text) {
    const rx = new RegExp(escapeRegex(text), "i");
    filter.$or = [{ name: rx }, { summary: rx }, { "roles.title": rx }, { "roles.skills": rx }];
  }
  const teams = await db.collection("teams").find(filter).sort({ updatedAt: -1 }).limit(limit).toArray();
  const people = await peopleById(db, teams.flatMap((t) => t.members.slice(0, 3).map((m) => m.userId)));
  const viewer = String(viewerId);
  return teams.map((t) => ({ ...cardView(t, people), isMember: t.memberIds.includes(viewer) }));
}

export async function myTeams(db, userId) {
  const teams = await db.collection("teams").find({ memberIds: String(userId) }).sort({ updatedAt: -1 }).limit(100).toArray();
  const led = teams.filter((t) => t.leadId === String(userId)).map((t) => t._id);
  const pending = led.length
    ? await db.collection("teamRequests").aggregate([{ $match: { teamId: { $in: led }, status: "pending" } }, { $group: { _id: "$teamId", n: { $sum: 1 } } }]).toArray()
    : [];
  const pendingById = new Map(pending.map((p) => [String(p._id), p.n]));
  const people = await peopleById(db, teams.flatMap((t) => t.members.slice(0, 3).map((m) => m.userId)));
  return teams.map((t) => ({
    ...cardView(t, people),
    isLead: t.leadId === String(userId),
    pendingRequests: pendingById.get(String(t._id)) || 0,
  }));
}

export async function myRequests(db, userId) {
  const reqs = await db.collection("teamRequests").find({ userId: String(userId) }).sort({ createdAt: -1 }).limit(100).toArray();
  const teams = await db
    .collection("teams")
    .find({ _id: { $in: [...new Set(reqs.map((r) => String(r.teamId)))].map((id) => new ObjectId(id)) } }, { projection: { name: 1, type: 1 } })
    .toArray();
  const byId = new Map(teams.map((t) => [String(t._id), t]));
  return reqs.map((r) => ({
    id: String(r._id),
    teamId: String(r.teamId),
    teamName: byId.get(String(r.teamId))?.name || "Team",
    teamType: byId.get(String(r.teamId))?.type || null,
    roleTitle: r.roleTitle,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    decidedAt: r.decidedAt?.toISOString() ?? null,
  }));
}

/** Full team page view. Pending requests are included only for the lead. */
export async function getTeamView(db, viewerId, id) {
  if (!ObjectId.isValid(id)) return null;
  const _id = new ObjectId(id);
  const team = await db.collection("teams").findOne({ _id });
  if (!team) return null;
  const viewer = String(viewerId);
  const isLead = team.leadId === viewer;
  const [pending, myRequest] = await Promise.all([
    isLead ? db.collection("teamRequests").find({ teamId: _id, status: "pending" }).sort({ createdAt: 1 }).toArray() : [],
    db.collection("teamRequests").findOne({ teamId: _id, userId: viewer, status: "pending" }),
  ]);
  const people = await peopleById(db, [...team.members.map((m) => m.userId), ...pending.map((r) => r.userId)]);
  return {
    id: String(team._id),
    version: team.version,
    name: team.name,
    type: team.type,
    summary: team.summary,
    about: team.about || "",
    workMode: team.workMode,
    commitment: team.commitment,
    status: team.status,
    roles: team.roles.map(({ id: rid, title, skills, openings, contribution }) => ({ id: rid, title, skills, openings, contribution })),
    members: team.members.map((m) => ({ ...(people.get(m.userId) || { id: m.userId, name: "Former member", image: null }), roleTitle: m.roleTitle, lead: m.lead })),
    isLead,
    isMember: team.memberIds.includes(viewer),
    myRequest: myRequest ? { id: String(myRequest._id), roleTitle: myRequest.roleTitle } : null,
    pending: pending.map((r) => ({
      id: String(r._id),
      roleTitle: r.roleTitle,
      message: r.message,
      createdAt: r.createdAt.toISOString(),
      person: people.get(r.userId) || { id: r.userId, name: "Member", image: null },
    })),
  };
}

/** Lead's edit form values. */
export async function getTeamForEdit(db, viewerId, id) {
  if (!ObjectId.isValid(id)) return null;
  const team = await db.collection("teams").findOne({ _id: new ObjectId(id) });
  if (!team) return null;
  if (team.leadId !== String(viewerId)) throw LEAD_ONLY();
  return {
    id: String(team._id),
    version: team.version,
    status: team.status,
    values: {
      name: team.name,
      type: team.type,
      summary: team.summary,
      about: team.about || "",
      workMode: team.workMode,
      commitment: team.commitment,
      status: team.status === "closed" ? "paused" : team.status,
      roles: team.roles.map(({ id: rid, title, skills, openings, contribution }) => ({ id: rid, title, skills, openings: String(openings), contribution })),
    },
  };
}

// ---------- requests + membership ----------

export async function requestToJoin(db, userId, teamId, { roleId, message }) {
  const _id = toId(teamId);
  userId = String(userId);
  await requireProfile(db, userId);
  const team = await db.collection("teams").findOne({ _id }, { projection: { status: 1, memberIds: 1, roles: 1, leadId: 1, name: 1 } });
  if (!team) throw NOT_FOUND();
  if (team.status !== "recruiting") throw new TeamError(409, "not_recruiting", "This team isn't taking requests right now.");
  if (team.memberIds.includes(userId)) throw new TeamError(409, "already_member", "You're already on this team.");
  const role = team.roles.find((r) => r.id === roleId);
  if (!role) throw new TeamError(400, "validation_failed", "Choose one of the open roles.");
  if (role.openings < 1) throw new TeamError(409, "role_full", "This role has been filled.");
  const pendingCount = await db.collection("teamRequests").countDocuments({ userId, status: "pending" });
  if (pendingCount >= TL.pendingPerUser) {
    throw new TeamError(429, "too_many_requests", `You have ${TL.pendingPerUser} requests waiting. Withdraw some before sending more.`);
  }
  try {
    await db.collection("teamRequests").insertOne({
      teamId: _id,
      roleId,
      roleTitle: role.title,
      userId,
      message: message || "",
      status: "pending",
      createdAt: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) throw new TeamError(409, "already_requested", "Your request to this team is already waiting.");
    throw err;
  }
  await notify(db, { userId: team.leadId, category: "team", type: "team_request", actorId: userId, subject: await displayName(db, userId), text: `asked to join ${team.name} as ${role.title}.`, link: `/teams/${teamId}`, refId: String(teamId) });
}

export async function withdrawJoinRequest(db, userId, teamId) {
  const res = await db
    .collection("teamRequests")
    .updateOne({ teamId: toId(teamId), userId: String(userId), status: "pending" }, { $set: { status: "withdrawn", decidedAt: new Date() } });
  if (res.matchedCount !== 1) throw new TeamError(409, "no_request", "There's no pending request to withdraw.");
}

export async function decideRequest(client, db, actorId, teamId, requestId, accept) {
  const _id = toId(teamId);
  if (!ObjectId.isValid(requestId)) throw new TeamError(404, "not_found", "This request doesn't exist.");
  const reqId = new ObjectId(requestId);
  actorId = String(actorId);
  const team = await db.collection("teams").findOne({ _id }, { projection: { leadId: 1 } });
  if (!team) throw NOT_FOUND();
  if (team.leadId !== actorId) throw LEAD_ONLY();

  const outcome = await withTransaction(client, async (session) => {
    const now = new Date();
    const req = await db.collection("teamRequests").findOneAndUpdate(
      { _id: reqId, teamId: _id, status: "pending" },
      { $set: { status: accept ? "accepted" : "declined", decidedAt: now, decidedBy: actorId } },
      { session, returnDocument: "after" },
    );
    if (!req) throw new TeamError(409, "already_decided", "This request was already handled.");
    if (!accept) return { result: "declined", userId: req.userId };
    const res = await db.collection("teams").updateOne(
      {
        _id,
        leadId: actorId,
        status: { $ne: "closed" },
        memberIds: { $ne: req.userId },
        [`members.${TL.teamSize - 1}`]: { $exists: false },
        roles: { $elemMatch: { id: req.roleId, openings: { $gte: 1 } } },
      },
      {
        $inc: { "roles.$[r].openings": -1, version: 1 },
        $push: { members: { userId: req.userId, roleTitle: req.roleTitle, lead: false, joinedAt: now } },
        $addToSet: { memberIds: req.userId },
        $set: { updatedAt: now },
      },
      { session, arrayFilters: [{ "r.id": req.roleId }] },
    );
    if (res.modifiedCount !== 1) {
      throw new TeamError(409, "cannot_accept", "This role is full, the team is full or closed, or they're already a member.");
    }
    return { result: "accepted", userId: req.userId };
  });
  const teamName = (await db.collection("teams").findOne({ _id }, { projection: { name: 1 } }))?.name || "The team";
  await notify(db, {
    userId: outcome.userId,
    category: "team",
    type: accept ? "team_accepted" : "team_declined",
    actorId,
    subject: teamName,
    text: accept ? "accepted your request to join." : "declined your request to join.",
    link: `/teams/${teamId}`,
    refId: String(teamId),
  });
  return outcome.result;
}

export async function removeMember(db, actorId, teamId, userId) {
  const _id = toId(teamId);
  if (String(actorId) === String(userId)) throw new TeamError(400, "self", "Leads can't remove themselves.");
  const res = await db.collection("teams").updateOne(
    { _id, leadId: String(actorId), memberIds: String(userId) },
    { $pull: { members: { userId: String(userId) }, memberIds: String(userId) }, $set: { updatedAt: new Date() }, $inc: { version: 1 } },
  );
  if (res.matchedCount === 1) {
    const t = await db.collection("teams").findOne({ _id }, { projection: { name: 1 } });
    await notify(db, { userId: String(userId), category: "team", type: "team_removed", actorId: String(actorId), subject: t?.name || "A team", text: "removed you from the team.", link: "/teams?tab=mine", refId: String(_id) });
    return;
  }
  const team = await db.collection("teams").findOne({ _id }, { projection: { leadId: 1 } });
  if (!team) throw NOT_FOUND();
  if (team.leadId !== String(actorId)) throw LEAD_ONLY();
  throw new TeamError(409, "not_member", "That person isn't on this team.");
}

export async function leaveTeam(db, userId, teamId) {
  const _id = toId(teamId);
  userId = String(userId);
  const team = await db.collection("teams").findOne({ _id }, { projection: { leadId: 1, memberIds: 1 } });
  if (!team) throw NOT_FOUND();
  if (!team.memberIds.includes(userId)) throw new TeamError(409, "not_member", "You aren't on this team.");
  if (team.leadId === userId) {
    throw new TeamError(409, "lead_cannot_leave", team.memberIds.length > 1 ? "Remove the other members or close the team before leaving." : "Close the team instead.");
  }
  await db.collection("teams").updateOne(
    { _id, memberIds: userId, leadId: { $ne: userId } },
    { $pull: { members: { userId }, memberIds: userId }, $set: { updatedAt: new Date() }, $inc: { version: 1 } },
  );
}
