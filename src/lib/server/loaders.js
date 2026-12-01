import "server-only";
import { getDb } from "./db";

/**
 * @template T
 * @typedef {{status:"ok", data:T} | {status:"empty"} | {status:"unconfigured", service:string} | {status:"error"}} Loaded
 */

/**
 * Run a read against MongoDB and classify the outcome.
 * @template T
 * @param {(db: import("mongodb").Db) => Promise<T>} query
 * @param {(data: T) => boolean} [isEmpty]
 * @returns {Promise<Loaded<T>>}
 */
export async function load(query, isEmpty = (d) => Array.isArray(d) && d.length === 0) {
  const db = getDb();
  if (!db) return { status: "unconfigured", service: "database" };
  try {
    const data = await query(db);
    if (data == null || isEmpty(data)) return { status: "empty" };
    return { status: "ok", data };
  } catch (err) {
    console.error("[load] query failed:", err?.name || "Error");
    return { status: "error" };
  }
}

/**
 * Top three of the most recently published monthly student standings (India scope).
 * Standings come only from published snapshots (F12); none exist on a new install.
 */
export function getLeaderboardPreview() {
  return load(async (db) => {
    const snap = await db
      .collection("rankingSnapshots")
      .find(
        { status: "published", kind: "college", scope: "india" },
        { projection: { periodLabel: 1, rows: { $slice: 3 } } },
      )
      .sort({ publishedAt: -1 })
      .limit(1)
      .next();
    if (!snap || !snap.rows?.length) return null;
    return {
      periodLabel: snap.periodLabel,
      rows: snap.rows.map((r) => ({ rank: r.rank, name: r.name, points: r.points })),
    };
  });
}

/** Published, upcoming opportunities for the public explore page. */
export function getPublishedOpportunities(kind, { limit = 12 } = {}) {
  const collection = kind === "hackathon" ? "hackathons" : "events";
  return load((db) =>
    db
      .collection(collection)
      .find(
        { status: "published", registrationClosesAt: { $gte: new Date() } },
        { projection: { title: 1, slug: 1, mode: 1, location: 1, registrationClosesAt: 1, teamSize: 1, category: 1 } },
      )
      .sort({ registrationClosesAt: 1 })
      .limit(limit)
      .toArray(),
  );
}

/** F31: approved colleges for the public community page (names and regions only). */
export function getApprovedColleges({ limit = 500 } = {}) {
  return load((db) =>
    db
      .collection("colleges")
      .find({ status: "approved" }, { projection: { _id: 0, name: 1, region: 1 } })
      .sort({ name: 1 })
      .limit(limit)
      .toArray(),
  );
}
