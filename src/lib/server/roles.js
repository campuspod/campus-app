import "server-only";
import { ObjectId } from "mongodb";

export class RoleError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function audit(db, actorId, action, userId, details) {
  await db.collection("auditLog").insertOne({ at: new Date(), actorId, action, target: { type: "user", id: userId }, details });
}

async function findUser(db, email) {
  const user = await db.collection("user").findOne({ email }, { projection: { _id: 1, roles: 1 } });
  if (!user) throw new RoleError(404, "not_found", "No account uses that email. They need to register first.");
  return user;
}

/** Admin-only: grant or revoke a global role by email, with an audit entry. */
export async function setRole(db, { email, role, grant, actorId }) {
  const user = await findUser(db, email);
  const update = grant ? { $addToSet: { roles: role } } : { $pull: { roles: role } };
  await db.collection("user").updateOne({ _id: user._id }, { ...update, $set: { updatedAt: new Date() } });
  await audit(db, actorId, grant ? "role.grant" : "role.revoke", user._id, { role });
  return { userId: String(user._id) };
}

/** Admin-only: make someone faculty for exactly one approved college (or revoke). */
export async function setFaculty(db, { email, collegeId, grant, actorId }) {
  const user = await findUser(db, email);
  if (!grant) {
    await db.collection("user").updateOne({ _id: user._id }, { $pull: { roles: "faculty" }, $unset: { facultyCollegeId: "" }, $set: { updatedAt: new Date() } });
    await audit(db, actorId, "role.revoke", user._id, { role: "faculty" });
    return { userId: String(user._id) };
  }
  if (!collegeId || !ObjectId.isValid(collegeId)) throw new RoleError(400, "validation_failed", "Choose a college.");
  const college = await db.collection("colleges").findOne({ _id: new ObjectId(collegeId), status: "approved" }, { projection: { name: 1 } });
  if (!college) throw new RoleError(400, "validation_failed", "That college isn't approved.");
  await db
    .collection("user")
    .updateOne({ _id: user._id }, { $addToSet: { roles: "faculty" }, $set: { facultyCollegeId: String(college._id), updatedAt: new Date() } });
  await audit(db, actorId, "role.grant", user._id, { role: "faculty", collegeId: String(college._id) });
  return { userId: String(user._id), college: college.name };
}

export async function listRoleHolders(db, role) {
  const users = await db
    .collection("user")
    .find({ roles: role }, { projection: { name: 1, email: 1, facultyCollegeId: 1 } })
    .sort({ name: 1 })
    .limit(500)
    .toArray();
  let names = new Map();
  if (role === "faculty") {
    const ids = [...new Set(users.map((u) => u.facultyCollegeId).filter((id) => id && ObjectId.isValid(id)))];
    const colleges = await db.collection("colleges").find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1 } }).toArray();
    names = new Map(colleges.map((c) => [String(c._id), c.name]));
  }
  return users.map((u) => ({ id: String(u._id), name: u.name || "", email: u.email, college: u.facultyCollegeId ? names.get(u.facultyCollegeId) || "Unknown college" : null }));
}

export async function approvedColleges(db) {
  const docs = await db.collection("colleges").find({ status: "approved" }, { projection: { name: 1, region: 1 } }).sort({ name: 1 }).limit(2000).toArray();
  return docs.map((c) => ({ id: String(c._id), name: c.name, region: c.region || null }));
}
