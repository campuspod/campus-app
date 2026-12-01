// Operator tool: import the company-tagged DSA problem set (owner decision 2026-11-22, see CLAUDE.md).
//   npm run dsa:verify                 rebuild in memory + run every check (must pass)
//   npm run dsa:import                 dry run: runs dsa:verify, validates, reports what would change
//   npm run dsa:import -- --apply      writes: inserts each problem as PUBLISHED, once
// Never edits or deletes existing problems. Idempotent: problems are keyed by importKey.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";
import { z } from "zod";

const root = path.resolve(import.meta.dirname, "../..");
const apply = process.argv.includes("--apply");
if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set. Add it to .env.local first.");
  process.exit(1);
}

console.log("Running dsa:verify …");
execFileSync(process.execPath, [path.join(root, "scripts/dsa/build.mjs"), "--check"], { stdio: "inherit" });

// Mirrors dsaValuesSchema in src/lib/server/schemas.js (that module is server-only).
const text = (min, max) => z.string().trim().min(min).max(max);
const io = z.string().max(20000);
const testCase = z.strictObject({ input: io, output: io });
const valuesSchema = z.strictObject({
  title: text(3, 100),
  topic: text(2, 40),
  difficulty: z.enum(["easy", "medium", "hard"]),
  tags: z.array(z.string().trim().min(1).max(30)).max(10),
  companies: z.array(z.string().trim().min(2).max(40)).max(6),
  statement: text(10, 6000),
  constraints: z.string().trim().max(2000),
  examples: z.array(z.strictObject({ input: z.string().max(2000), output: z.string().max(2000), explanation: z.string().trim().max(1000) })).min(1).max(3),
  languages: z.array(z.enum(["java", "python", "cpp", "javascript"])).min(1),
  timeLimitMs: z.number().int().min(500).max(10000),
  sampleTests: z.array(testCase).max(5),
  hiddenTests: z.array(testCase).min(1).max(50),
});

const { problems } = JSON.parse(readFileSync(path.join(root, "data/dsa/problems.json"), "utf8"));
const bad = [];
for (const p of problems) {
  const r = valuesSchema.safeParse(p.values);
  if (!r.success) bad.push(`${p.importKey}: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
}
if (bad.length) {
  console.error(`${bad.length} problem(s) fail validation:\n- ${bad.join("\n- ")}`);
  process.exit(1);
}

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, appName: "campus-pod-ops" });
await client.connect();
try {
  const db = client.db(process.env.MONGODB_DB || undefined);
  const col = db.collection("dsaProblems");
  const existing = new Set((await col.find({ importKey: { $exists: true } }, { projection: { importKey: 1 } }).toArray()).map((d) => d.importKey));
  const titles = new Set((await col.find({ status: { $ne: "archived" } }, { projection: { title: 1 } }).toArray()).map((d) => d.title.toLowerCase()));
  const toInsert = [];
  const skipped = [];
  const now = new Date();
  for (const p of problems) {
    if (existing.has(p.importKey)) skipped.push(`${p.importKey}: already imported`);
    else if (titles.has(p.values.title.toLowerCase())) skipped.push(`${p.importKey}: a problem titled "${p.values.title}" already exists`);
    else
      toInsert.push({
        ...p.values,
        companiesLower: p.values.companies.map((c) => c.toLowerCase()),
        status: "published",
        version: 2,
        createdBy: "operator-import",
        importKey: p.importKey,
        source: {
          kind: "company-tagged-import",
          companyTags: "Reported in interviews, per community snapshots of LeetCode company tags (see data/research/company-dsa/)",
          reportedByCompanies: p.reportedByCompanies,
          statement: "original",
        },
        createdAt: now,
        updatedAt: now,
      });
  }
  console.log(`${toInsert.length} to import as published, ${skipped.length} skipped${apply ? "" : " (dry run: pass --apply to write)"}`);
  for (const s of skipped) console.log("  skip:", s);
  if (apply && toInsert.length) {
    await col.createIndex({ importKey: 1 }, { unique: true, partialFilterExpression: { importKey: { $exists: true } }, name: "dsa_import_key" });
    let inserted = 0;
    for (const doc of toInsert) {
      try {
        await col.insertOne(doc);
        inserted++;
      } catch (e) {
        if (e?.code === 11000) console.log("  skip (raced):", doc.importKey);
        else throw e;
      }
    }
    await db.collection("auditLog").insertOne({ at: new Date(), actorId: "operator-import", action: "dsa.import", target: { type: "dsaProblems", count: inserted }, note: "Company-tagged DSA set, owner decision 2026-11-22" });
    console.log(`imported ${inserted} problems`);
  }
} finally {
  await client.close();
}
