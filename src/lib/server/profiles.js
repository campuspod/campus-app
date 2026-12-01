import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";

/** Escape user input for a literal, case-insensitive prefix regex. */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function userObjectId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

const isAdminUser = (user) => Array.isArray(user?.roles) && user.roles.includes("admin");

/** Fields safe to show other members (never email or mobile). */
function publicView(user, profile, college) {
  return {
    admin: isAdminUser(user),
    title: isAdminUser(user) ? profile?.title || "Campus Pod team" : "",
    id: String(user._id),
    name: profile?.name || user.name || "Member",
    image: user.image || null,
    program: profile?.program || "",
    gradYear: profile?.gradYear ?? null,
    city: profile?.city || "",
    about: profile?.about || "",
    github: profile?.github || "",
    linkedin: profile?.linkedin || "",
    skills: profile?.skills || [],
    achievements: profile?.achievements || [],
    projects: profile?.projects || [],
    certificates: profile?.certificates || [],
    college: college ? { name: college.name } : null,
    completed: Boolean(profile?.completedAt),
  };
}

async function collegeFor(db, user) {
  if (!user?.collegeId || !ObjectId.isValid(String(user.collegeId))) return null;
  return db.collection("colleges").findOne({ _id: new ObjectId(String(user.collegeId)) }, { projection: { name: 1 } });
}

/** Member profile by user id, or null when the user doesn't exist. */
export async function getMemberProfile(db, id) {
  const _id = userObjectId(id);
  if (!_id) return null;
  const user = await db.collection("user").findOne({ _id }, { projection: { name: 1, image: 1, collegeId: 1, roles: 1 } });
  if (!user) return null;
  const [profile, college] = await Promise.all([db.collection("profiles").findOne({ _id: String(_id) }), collegeFor(db, user)]);
  return publicView(user, profile, college);
}

/** Owner's editable values (form initial state). */
export async function getOwnProfileForm(db, sessionUser) {
  const [profile, college] = await Promise.all([
    db.collection("profiles").findOne({ _id: String(sessionUser.id) }),
    collegeFor(db, sessionUser),
  ]);
  return {
    values: {
      name: profile?.name || sessionUser.name || "",
      program: profile?.program || "",
      gradYear: profile?.gradYear ? String(profile.gradYear) : "",
      city: profile?.city || "",
      about: profile?.about || "",
      github: profile?.github || "",
      linkedin: profile?.linkedin || "",
      skills: profile?.skills || [],
      achievements: (profile?.achievements || []).map(({ title }) => ({ title })),
      projects: (profile?.projects || []).map(({ title, link, description }) => ({ title, link: link || "", description: description || "" })),
      certificates: (profile?.certificates || []).map(({ name, issuer }) => ({ name, issuer: issuer || "" })),
    },
    college: college ? { name: college.name } : null,
    completed: Boolean(profile?.completedAt),
  };
}

/** F33: an admin's staff profile (no student fields). */
export async function getStaffProfile(db, sessionUser) {
  const p = await db.collection("profiles").findOne({ _id: String(sessionUser.id) }, { projection: { name: 1, title: 1, about: 1, linkedin: 1 } });
  return { name: p?.name || sessionUser.name || "", title: p?.title || "", about: p?.about || "", linkedin: p?.linkedin || "" };
}

/** F33: save an admin's staff profile; the caller (adminPost) has already checked the admin role. */
export async function saveStaffProfile(db, userId, values) {
  const now = new Date();
  await db.collection("profiles").updateOne(
    { _id: String(userId) },
    { $set: { kind: "staff", name: values.name, nameLower: values.name.toLowerCase(), title: values.title, about: values.about, linkedin: values.linkedin, updatedAt: now }, $setOnInsert: { completedAt: now, createdAt: now } },
    { upsert: true },
  );
  const _id = userObjectId(userId);
  if (_id) await db.collection("user").updateOne({ _id }, { $set: { name: values.name, updatedAt: now } });
  return getStaffProfile(db, { id: userId, name: values.name });
}

export async function isProfileComplete(db, userId) {
  const p = await db.collection("profiles").findOne({ _id: String(userId) }, { projection: { completedAt: 1 } });
  return Boolean(p?.completedAt);
}

/** Owner-only write (the caller passes the session user's id). */
export async function saveProfile(db, userId, values) {
  const now = new Date();
  const withIds = (list) => list.map((item) => ({ id: randomUUID(), ...item }));
  const doc = {
    ...values,
    nameLower: values.name.toLowerCase(),
    skillsLower: values.skills.map((s) => s.toLowerCase()),
    achievements: withIds(values.achievements),
    projects: withIds(values.projects),
    certificates: withIds(values.certificates),
    updatedAt: now,
  };
  await db
    .collection("profiles")
    .updateOne({ _id: String(userId) }, { $set: doc, $setOnInsert: { completedAt: now, createdAt: now } }, { upsert: true });
  const _id = userObjectId(userId);
  if (_id) await db.collection("user").updateOne({ _id }, { $set: { name: values.name, updatedAt: now } });
}

/** Signed-in member search by name prefix or exact skill. */
export async function searchMembers(db, query, limit = 20) {
  const q = String(query || "").trim().toLowerCase().slice(0, 60);
  if (q.length < 2) return [];
  const prefix = new RegExp(`^${escapeRegex(q)}`);
  const profiles = await db
    .collection("profiles")
    .find({ $or: [{ nameLower: prefix }, { skillsLower: q }] }, { projection: { name: 1, program: 1, gradYear: 1, skills: 1 } })
    .sort({ nameLower: 1 })
    .limit(limit)
    .toArray();
  const ids = profiles.map((p) => userObjectId(p._id)).filter(Boolean);
  const users = await db.collection("user").find({ _id: { $in: ids } }, { projection: { image: 1, collegeId: 1 } }).toArray();
  const collegeIds = [...new Set(users.map((u) => String(u.collegeId || "")).filter((id) => ObjectId.isValid(id)))];
  const colleges = await db
    .collection("colleges")
    .find({ _id: { $in: collegeIds.map((id) => new ObjectId(id)) } }, { projection: { name: 1 } })
    .toArray();
  const userById = new Map(users.map((u) => [String(u._id), u]));
  const collegeById = new Map(colleges.map((c) => [String(c._id), c.name]));
  return profiles
    .filter((p) => userById.has(p._id))
    .map((p) => {
      const u = userById.get(p._id);
      return {
        id: p._id,
        name: p.name,
        image: u.image || null,
        program: p.program || "",
        gradYear: p.gradYear ?? null,
        skills: (p.skills || []).slice(0, 5),
        college: collegeById.get(String(u.collegeId)) || null,
      };
    });
}

/**
 * Explore students: completed profiles, newest first. scope "college" (viewer's
 * college) or "all"; optional name-prefix / exact-skill query. Includes the
 * viewer's connection state per person. Never returns email or mobile.
 */
export async function browseMembers(db, viewer, { scope = "college", q = "", limit = 30 } = {}) {
  const me = String(viewer.id);
  const filter = { completedAt: { $exists: true }, _id: { $ne: me } };
  const text = String(q || "").trim().toLowerCase().slice(0, 60);
  if (text.length >= 2) filter.$or = [{ nameLower: new RegExp(`^${escapeRegex(text)}`) }, { skillsLower: text }];
  if (scope === "college" && viewer.collegeId) {
    const ids = (await db.collection("user").find({ collegeId: String(viewer.collegeId) }, { projection: { _id: 1 } }).toArray()).map((u) => String(u._id));
    filter._id = { $in: ids.filter((id) => id !== me) };
  }
  const profiles = await db
    .collection("profiles")
    .find(filter, { projection: { name: 1, program: 1, gradYear: 1, skills: 1, city: 1 } })
    .sort({ completedAt: -1 })
    .limit(limit)
    .toArray();
  const ids = profiles.map((p) => p._id);
  const [users, conns] = await Promise.all([
    db.collection("user").find({ _id: { $in: ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id)) } }, { projection: { image: 1, collegeId: 1 } }).toArray(),
    db.collection("connections").find({ users: me }, { projection: { users: 1, status: 1, requester: 1 } }).toArray(),
  ]);
  const collegeIds = [...new Set(users.map((u) => String(u.collegeId || "")).filter((c) => ObjectId.isValid(c)))];
  const colleges = await db.collection("colleges").find({ _id: { $in: collegeIds.map((c) => new ObjectId(c)) } }, { projection: { name: 1 } }).toArray();
  const collegeName = new Map(colleges.map((c) => [String(c._id), c.name]));
  const userById = new Map(users.map((u) => [String(u._id), u]));
  const state = new Map();
  for (const c of conns) {
    const other = c.users.find((u) => u !== me);
    state.set(other, c.status === "accepted" ? "connected" : c.requester === me ? "outgoing" : "incoming");
  }
  return profiles
    .filter((p) => userById.has(p._id))
    .map((p) => {
      const u = userById.get(p._id);
      return {
        id: p._id,
        name: p.name,
        image: u.image || null,
        program: p.program || "",
        gradYear: p.gradYear ?? null,
        city: p.city || "",
        skills: (p.skills || []).slice(0, 6),
        college: collegeName.get(String(u.collegeId)) || null,
        state: state.get(p._id) || "none",
      };
    });
}
