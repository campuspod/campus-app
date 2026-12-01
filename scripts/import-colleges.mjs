// Operator tool: import a VERIFIED college list (output of verify-colleges.mjs).
// Dry run by default; pass --apply to write. Never deletes or edits existing colleges.
// Usage: npm run colleges:import -- data/colleges/north-india.verified.json [--apply]
import { readFileSync } from "node:fs";
import { MongoClient } from "mongodb";
import { normalizeDomain, rules } from "../src/lib/shared/validators.js";
import { REGIONS } from "../src/lib/shared/regions.js";

const file = process.argv.find((a) => a.endsWith(".verified.json"));
const apply = process.argv.includes("--apply");
if (!file) {
  console.error("Pass a *.verified.json file produced by scripts/verify-colleges.mjs");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set. Add it to .env.local first.");
  process.exit(1);
}
const { passed, method } = JSON.parse(readFileSync(file, "utf8"));

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, appName: "campus-pod-ops" });
await client.connect();
const db = client.db(process.env.MONGODB_DB || undefined);
const colleges = db.collection("colleges");
const existing = await colleges.find({ status: "approved" }, { projection: { name: 1, domains: 1 } }).toArray();
const takenDomains = new Set(existing.flatMap((c) => c.domains || []));
const takenNames = new Set(existing.map((c) => c.name.toLowerCase()));

const now = new Date();
const toInsert = [];
const skipped = [];
for (const c of passed) {
  const domain = normalizeDomain(c.domain);
  const problem = rules.domain(domain) || rules.website(c.website) || rules.collegeName(c.name) || (!REGIONS.includes(c.region) ? "unknown region" : null);
  if (problem) skipped.push(`${c.name}: ${problem}`);
  else if (takenDomains.has(domain)) skipped.push(`${c.name}: domain ${domain} already approved`);
  else if (takenNames.has(c.name.toLowerCase())) skipped.push(`${c.name}: name already approved`);
  else {
    takenDomains.add(domain);
    takenNames.add(c.name.toLowerCase());
    toInsert.push({
      name: c.name,
      website: new URL(c.website).origin,
      domains: [domain],
      status: "approved",
      region: c.region,
      state: c.state,
      createdAt: now,
      approvedBy: "operator-import",
      source: "public-research",
      verification: { method, verifiedAt: new Date(c.verifiedAt), by: c.verifiedBy || "http", evidence: c.evidence?.title || "" },
    });
  }
}

console.log(`${toInsert.length} to import, ${skipped.length} skipped${apply ? "" : " (dry run — pass --apply to write)"}`);
for (const s of skipped) console.log("  skip:", s);
if (apply && toInsert.length) {
  let inserted = 0;
  for (const doc of toInsert) {
    try {
      await colleges.insertOne(doc);
      inserted += 1;
    } catch (err) {
      if (err?.code === 11000) console.log("  skip (raced):", doc.name);
      else throw err;
    }
  }
  await db.collection("auditLog").insertOne({
    at: new Date(),
    actorId: "operator-import",
    action: "college.import",
    target: { type: "file", id: file },
    details: { inserted, skipped: skipped.length, source: "public-research", regions: [...new Set(toInsert.map((d) => d.region))] },
  });
  console.log(`Imported ${inserted} colleges into ${db.databaseName}.`);
}
await client.close();
