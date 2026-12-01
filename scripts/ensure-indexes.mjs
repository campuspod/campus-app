// Operator tool: create every index the app relies on (idempotent; creates no documents).
// Usage: npm run db:indexes   (reads .env.local; needs MONGODB_URI)
import { MongoClient } from "mongodb";
import { ensureIndexes } from "../src/lib/server/indexes.js";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set. Add it to .env.local first.");
  process.exit(1);
}
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, appName: "campus-pod-ops" });
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || undefined);
  await ensureIndexes(db);
  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name).sort();
  let total = 0;
  for (const name of names) {
    const idx = await db.collection(name).indexes();
    total += idx.length;
    console.log(`${name.padEnd(24)} ${String(idx.length).padStart(2)} indexes`);
  }
  console.log(`\n${db.databaseName}: ${names.length} collections, ${total} indexes. OK`);
} catch (err) {
  console.error("Index check failed:", err?.codeName || err?.name || "Error", err?.message?.split("\n")[0] ?? "");
  process.exitCode = 1;
} finally {
  await client.close();
}
