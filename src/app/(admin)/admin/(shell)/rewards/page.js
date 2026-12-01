import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { listRewards } from "@/lib/server/rewards";
import { publishedPeriods } from "@/lib/server/rankings";
import { periodLabel, recentPeriods } from "@/lib/shared/periods";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import o from "@/components/hackathons/organizer.module.scss";
import styles from "../admin.module.scss";

export const metadata = { title: "Monthly rewards" };

export default async function RewardsAdminPage() {
  await requireAdmin("/admin/rewards");
  let status = "ok";
  let rewards = new Map();
  let published = new Set();
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      rewards = new Map((await listRewards(db)).map((r) => [r.period, r]));
      published = new Set(await publishedPeriods(db));
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <h1 className={styles.pageTitle}>Monthly rewards</h1>
      <p className={styles.lead}>Set each month&apos;s reward, publish the month&apos;s standings once it ends, then award the top eligible student.</p>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" ? (
        <ul className={o.eventList}>
          {recentPeriods(7).map((p, i) => {
            const r = rewards.get(p);
            return (
              <li key={p}>
                <Link href={`/admin/rewards/${p}`} className={o.eventRow}>
                  <span className={o.tile}>
                    <Icon name="gift" size={22} />
                  </span>
                  <span>
                    <span className={o.eventName}>
                      {periodLabel(p)}
                      {i === 0 ? " (current)" : ""}
                    </span>
                    <span className={o.muted}>
                      {" "}
                      · {r ? r.title : "No reward set"} · {published.has(p) ? "Standings published" : "Standings not published"}
                      {r?.winner ? ` · Awarded to ${r.winner.name}` : ""}
                    </span>
                  </span>
                  <span className={o.statusPill} data-status={r ? r.status : "archived"}>
                    {r ? (r.status === "published" ? "Published" : "Draft") : "None"}
                  </span>
                  <Icon name="arrow" size={20} />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}
