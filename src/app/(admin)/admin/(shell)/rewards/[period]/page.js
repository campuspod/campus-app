import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getReward, reviewCandidates } from "@/lib/server/rewards";
import { isPeriod, periodLabel, periodOf } from "@/lib/shared/periods";
import { StatePanel } from "@/components/ui/StatePanel";
import { AwardButton, PublishStandings, RewardForm } from "@/components/rankings/RewardAdmin";
import o from "@/components/hackathons/organizer.module.scss";
import styles from "../../admin.module.scss";

export const metadata = { title: "Monthly reward" };

export default async function RewardPeriodPage({ params }) {
  const { period } = await params;
  await requireAdmin(`/admin/rewards/${period}`);
  if (!isPeriod(period) || period > periodOf()) notFound();
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let reward;
  let review;
  try {
    const db = getDb();
    [reward, review] = await Promise.all([getReward(db, period), reviewCandidates(db, period)]);
  } catch {
    return <StatePanel variant="error" />;
  }
  const isCurrent = period === periodOf();
  const canAward = reward?.status === "published" && review.published && !reward.winner;

  return (
    <>
      <p className={styles.lead}>
        <Link href="/admin/rewards">Monthly rewards</Link> / {periodLabel(period)}
      </p>
      <h1 className={styles.pageTitle}>{periodLabel(period)}</h1>

      <section className={o.card} aria-labelledby="reward-h">
        <h2 id="reward-h" className={o.cardTitle}>
          Reward
        </h2>
        <RewardForm
          period={period}
          initial={reward ? { title: reward.title, description: reward.description, eligibility: reward.eligibility } : null}
          status={reward?.status || null}
          locked={Boolean(reward?.winner)}
        />
      </section>

      <section className={o.card} aria-labelledby="standings-h">
        <h2 id="standings-h" className={o.cardTitle}>
          Standings review
        </h2>
        <p className={o.muted}>
          {review.published
            ? "Standings are published and frozen. The landing page and past-month rankings use them."
            : isCurrent
              ? "Live standings. Publish once the month has ended so late activity is included."
              : "Live standings for this month, not yet published."}
        </p>
        {!review.published ? <PublishStandings period={period} disabled={false} /> : null}
        {reward?.winner ? (
          <p className={o.waiting}>
            Awarded to <strong>&nbsp;{reward.winner.name}&nbsp;</strong> (rank {reward.winner.rank}, {reward.winner.points} points).
          </p>
        ) : null}
        {review.rows.length ? (
          <table className={o.table}>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Student</th>
                <th scope="col">College</th>
                <th scope="col">Points</th>
                <th scope="col">Eligible</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {review.rows.map((r) => (
                <tr key={r.userId}>
                  <td>{r.rank}</td>
                  <td>
                    <Link href={`/profile/${r.userId}`}>{r.name}</Link>
                  </td>
                  <td>{r.collegeName}</td>
                  <td>{r.points}</td>
                  <td>{r.eligible ? "Yes" : "No — profile incomplete"}</td>
                  <td>{canAward && r.eligible ? <AwardButton period={period} userId={r.userId} name={r.name} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={o.muted}>No ranked students for this month yet.</p>
        )}
        {!canAward && !reward?.winner ? (
          <p className={o.muted}>
            To award: {reward?.status === "published" ? "" : "publish the reward, "}
            {review.published ? "" : "publish the standings, "}then choose the top eligible student.
          </p>
        ) : null}
      </section>
    </>
  );
}
