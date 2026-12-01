import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { latestPendingRequests, countCollegeRequests } from "@/lib/server/colleges";
import { reportQueue } from "@/lib/server/posts";
import { getReward } from "@/lib/server/rewards";
import { periodLabel, periodOf } from "@/lib/shared/periods";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { formatDateTime } from "@/lib/shared/format";
import styles from "./admin.module.scss";

export const metadata = { title: "Admin dashboard" };

async function loadReview() {
  if (!isReady("database")) return { status: "unconfigured" };
  try {
    const db = getDb();
    const [items, counts, reports] = await Promise.all([latestPendingRequests(db, 5), countCollegeRequests(db), reportQueue(db, 50)]);
    const total = counts.pending + reports.length;
    return { status: total ? "ok" : "empty", items, reports: reports.slice(0, 5), total, pendingColleges: counts.pending };
  } catch {
    return { status: "error" };
  }
}

export default async function AdminOverviewPage() {
  await requireAdmin("/admin");
  const review = await loadReview();
  const reward = review.status === "unconfigured" ? null : await getReward(getDb(), periodOf()).catch(() => null);
  return (
    <>
      <h1 className={styles.pageTitle}>Admin dashboard</h1>

      <section className={styles.card} aria-labelledby="needs-review">
        <div className={styles.cardHead}>
          <span className={styles.tile}><Icon name="clipboard" size={26} /></span>
          <div>
            <h2 id="needs-review" className={styles.cardTitle}>Needs review</h2>
            <p className={styles.cardSub}>Items that require admin action</p>
          </div>
          {review.status === "ok" ? (
            <span className={styles.count}>
              {review.total} {review.total === 1 ? "item" : "items"}
            </span>
          ) : null}
        </div>

        {review.status === "ok" ? (
          <ul className={styles.reviewList}>
            {review.items.map((r) => (
              <li key={r.id} className={styles.reviewRow}>
                <span className={styles.tile}><Icon name="bank" size={24} /></span>
                <div className={styles.reviewText}>
                  <p className={styles.reviewTitle}>New college request</p>
                  <p>Email domain: <strong>@{r.domain}</strong></p>
                  <p className={styles.clip}>College website: {r.website}</p>
                </div>
                <p className={styles.when}>Submitted {formatDateTime(r.submittedAt)}</p>
                <Link className={`btn btn-primary ${styles.rowCta}`} href={`/admin/colleges#request-${r.id}`}>
                  Review college <Icon name="arrow" size={18} />
                </Link>
              </li>
            ))}
            {review.reports.map((r) => (
              <li key={r.postId} className={styles.reviewRow}>
                <span className={styles.tile}><Icon name="flag" size={24} /></span>
                <div className={styles.reviewText}>
                  <p className={styles.reviewTitle}>Reported post</p>
                  <p className={`${styles.clip} ${styles.quote}`}>“{r.text}”</p>
                  <p>Reason: {r.reasons.join(", ")} · {r.count} {r.count === 1 ? "report" : "reports"}</p>
                </div>
                <p className={styles.when}>Reported {formatDateTime(r.lastAt)}</p>
                <Link className={`btn btn-primary ${styles.rowCta}`} href={`/admin/moderation#report-${r.postId}`}>
                  Review report <Icon name="arrow" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.cardBody}>
            <StatePanel
              variant={review.status}
              title={review.status === "empty" ? "Nothing needs review" : undefined}
              body={
                review.status === "empty"
                  ? "New college requests and reported posts appear here."
                  : undefined
              }
            />
          </div>
        )}
        {review.status === "ok" && review.pendingColleges > review.items.length ? (
          <p className={styles.more}>
            <Link href="/admin/colleges">See all {review.pendingColleges} pending college requests</Link>
          </p>
        ) : null}
      </section>

      <div className={styles.split}>
        <section className={styles.card} aria-labelledby="learning">
          <div className={styles.cardHead}>
            <span className={styles.tile}><Icon name="layers" size={26} /></span>
            <div>
              <h2 id="learning" className={styles.cardTitle}>Learning content</h2>
              <p className={styles.cardSub}>Add and maintain quizzes and DSA problems</p>
            </div>
          </div>
          <div className={styles.actions}>
            <Link href="/admin/quizzes/new" className="btn btn-primary">
              <Icon name="doc" size={20} /> Create quiz <Icon name="arrow" size={18} />
            </Link>
            <Link href="/admin/dsa/new" className="btn btn-outline">
              <Icon name="code" size={20} /> Add DSA problem <Icon name="arrow" size={18} />
            </Link>
          </div>
        </section>

        <section className={styles.card} aria-labelledby="reward">
          <div className={styles.cardHead}>
            <span className={styles.tile}><Icon name="gift" size={26} /></span>
            <div>
              <h2 id="reward" className={styles.cardTitle}>Monthly reward</h2>
            </div>
          </div>
          <div className={styles.cardBody}>
            {reward ? (
              <div className={styles.rewardRow}>
                <div>
                  <p className={styles.reviewTitle}>{reward.title}</p>
                  <p className={styles.cardSub}>
                    {periodLabel(reward.period)} · {reward.winner ? `Awarded to ${reward.winner.name}` : reward.status === "published" ? "Published" : "Draft"}
                  </p>
                </div>
                <Link href={`/admin/rewards/${reward.period}`} className="btn btn-primary btn-sm">
                  Review standings <Icon name="arrow" size={16} />
                </Link>
              </div>
            ) : (
              <StatePanel variant="empty" compact title="No reward set up" body="Set this month's reward and review standings." action={{ href: `/admin/rewards/${periodOf()}`, label: "Set up reward" }} />
            )}
          </div>
        </section>
      </div>
    </>
  );
}
