#!/usr/bin/env node
/**
 * Operator-only first-owner setup.
 *   npm run owner:setup -- --email you@example.com
 * Reads MONGODB_URI / MONGODB_DB / APP_URL from the environment (or .env.local).
 * Prints a one-time link (valid 30 minutes) where the owner sets their name and password.
 * Refuses when an owner already exists. Creates no other data.
 */
import { createHash, randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";

const TTL_MS = 30 * 60 * 1000;

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function fail(message) {
  console.error(`owner:setup — ${message}`);
  process.exit(1);
}

const email = String(arg("email") || "").trim().toLowerCase();
if (!/^[^\s@]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email)) {
  fail("pass the owner's real email: npm run owner:setup -- --email you@example.com");
}
if (!process.env.MONGODB_URI) fail("MONGODB_URI is not set (add it to .env.local).");

const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || undefined);

  if (await db.collection("user").findOne({ roles: "owner" }, { projection: { _id: 1 } })) {
    fail("an owner already exists. Grant further roles from the admin dashboard.");
  }

  const token = randomBytes(32).toString("base64url");
  await db.collection("ownerSetup").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.collection("ownerSetup").replaceOne(
    { _id: "owner" },
    {
      _id: "owner",
      email,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + TTL_MS),
      usedAt: null,
    },
    { upsert: true },
  );

  console.log(`\nOne-time owner setup link for ${email} (expires in 30 minutes, single use):\n`);
  console.log(`  ${appUrl}/setup/owner#${token}\n`);
  console.log("Open it in your own browser. Don't share it or paste it into chat or tickets.\n");
} catch (err) {
  fail(`could not reach MongoDB (${err?.name || "Error"}).`);
} finally {
  await client.close().catch(() => {});
}
