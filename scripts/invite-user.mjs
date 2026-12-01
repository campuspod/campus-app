#!/usr/bin/env node
/**
 * Operator-only one-time invite (F30), e.g. for co-founders before SMTP is configured.
 *   npm run user:invite -- --email person@example.com --name "Full Name"
 *   npm run user:invite person@example.com "Full Name"        (PowerShell-friendly)
 * Reads MONGODB_URI / MONGODB_DB / APP_URL from the environment (or .env.local).
 * Prints a single-use link (valid 24 hours) where that person sets THEIR OWN password.
 * Creates a student account only; grant admin later from /admin/roles. Creates no other data.
 */
import { createHash, randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";

const TTL_MS = 24 * 60 * 60 * 1000;

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
function fail(message) {
  console.error(`user:invite — ${message}`);
  process.exit(1);
}

// PowerShell's npm shim drops "--flag" words, so positional args work too: <email> <full name…>
const positional = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const email = String(arg("email") || positional[0] || "").trim().toLowerCase();
const name = String(arg("name") || positional.slice(1).join(" ") || "").trim().replace(/\s+/g, " ");
if (!/^[^\s@]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email)) fail('pass a real email: npm run user:invite -- --email person@example.com --name "Full Name"');
if (/@gmail\.com$/.test(email) && email.split("@")[0].replace(/\./g, "").length < 6) fail(`${email} can't be a Gmail address (Gmail usernames have at least 6 characters). Check it.`);
if (name.length < 2 || name.length > 80) fail('pass the person\'s full name: --name "Full Name"');
if (!process.env.MONGODB_URI) fail("MONGODB_URI is not set (add it to .env.local).");

const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || undefined);
  if (await db.collection("user").findOne({ email }, { projection: { _id: 1 } })) fail(`an account for ${email} already exists.`);
  const token = randomBytes(32).toString("base64url");
  await db.collection("userInvites").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.collection("userInvites").deleteMany({ email, usedAt: null });
  await db.collection("userInvites").insertOne({
    _id: createHash("sha256").update(token).digest("hex"),
    email,
    name,
    role: "student",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + TTL_MS),
    usedAt: null,
  });
  console.log(`\nOne-time invite for ${name} <${email}> (expires in 24 hours, single use):\n`);
  console.log(`  ${appUrl}/setup/invite#${token}\n`);
  console.log("Send it privately to that person only. Don't paste it into chat, tickets or group messages.\n");
} catch (err) {
  fail(`could not reach MongoDB (${err?.name || "Error"}).`);
} finally {
  await client.close().catch(() => {});
}
