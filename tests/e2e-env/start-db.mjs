// Starts the throwaway E2E database and inserts test-only fixtures. Dies with the process.
import { createServer } from "node:http";
import { mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { AUTH_SECRET, BASE_URL, DB_HEALTH_PORT, DB_PORT, MONGODB_DB, MONGODB_URI, STATE_DIR, assertIsolated } from "./config.mjs";

const replSet = await MongoMemoryReplSet.create({ replSet: { name: "e2e", count: 1, storageEngine: "wiredTiger" }, instanceOpts: [{ port: DB_PORT, ip: "127.0.0.1" }] });
const uri = `mongodb://127.0.0.1:${DB_PORT}/?replicaSet=e2e`;
assertIsolated(uri);
const client = await MongoClient.connect(MONGODB_URI);
const db = client.db(MONGODB_DB);

const now = new Date();
const collegeA = new ObjectId();
const collegeB = new ObjectId();
await db.collection("colleges").insertMany([
  { _id: collegeA, name: "E2E Test College A", website: "https://a.e2e.test", domains: ["a.e2e.test"], status: "approved", region: "north", createdAt: now },
  { _id: collegeB, name: "E2E Test College B", website: "https://b.e2e.test", domains: ["b.e2e.test"], status: "approved", region: "west", createdAt: now },
]);

const auth = betterAuth({ baseURL: BASE_URL, secret: AUTH_SECRET, database: mongodbAdapter(db, { client }), emailAndPassword: { enabled: true, minPasswordLength: 10 } });
const users = {
  studentA: { email: "student-a@a.e2e.test", name: "E2E Student A", collegeId: String(collegeA), roles: ["student"] },
  studentB: { email: "student-b@a.e2e.test", name: "E2E Student B", collegeId: String(collegeA), roles: ["student"] },
  studentC: { email: "student-c@b.e2e.test", name: "E2E Student C", collegeId: String(collegeB), roles: ["student"] },
  organizer: { email: "organizer@a.e2e.test", name: "E2E Organizer", collegeId: String(collegeA), roles: ["student", "organizer"] },
  admin: { email: "admin@ops.e2e.test", name: "E2E Admin", roles: ["admin"] },
  faculty: { email: "faculty@a.e2e.test", name: "E2E Faculty", roles: ["faculty"], facultyCollegeId: String(collegeA) },
};
for (const u of Object.values(users)) {
  u.password = `E2e-${randomBytes(12).toString("base64url")}`;
  await auth.api.signUpEmail({ body: { email: u.email, password: u.password, name: u.name } });
  const set = { roles: u.roles, emailVerified: true, ...(u.collegeId ? { collegeId: u.collegeId } : {}), ...(u.facultyCollegeId ? { facultyCollegeId: u.facultyCollegeId } : {}) };
  const res = await db.collection("user").findOneAndUpdate({ email: u.email }, { $set: set }, { returnDocument: "after" });
  u.id = String(res._id);
}

mkdirSync(STATE_DIR, { recursive: true });
writeFileSync(`${STATE_DIR}/fixtures.json`, JSON.stringify({ colleges: { A: String(collegeA), B: String(collegeB) }, users }, null, 2));

const server = createServer((req, res) => {
  res.writeHead(req.url === "/health" ? 200 : 404, { "content-type": "text/plain" });
  res.end(req.url === "/health" ? "ok" : "not found");
}).listen(DB_HEALTH_PORT, "127.0.0.1");
console.log(`[e2e-db] ready on 127.0.0.1:${DB_PORT} (test-only fixtures: ${Object.keys(users).length} users, 2 colleges)`);

async function stop() {
  server.close();
  await client.close().catch(() => {});
  await replSet.stop().catch(() => {});
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
