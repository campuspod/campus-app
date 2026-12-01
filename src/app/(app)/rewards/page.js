import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getReward, listRewards, myRewardProgress } from "@/lib/server/rewards";
import { isPeriod, periodLabel, periodOf } from "@/lib/shared/periods";
import { StarArt } from "@/components/brand/Art";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/rankings/rankings.module.scss";
import { PageHero } from "@/components/app/PageHero";
import hero from "@/components/app/page-hero.module.scss";

export const metadata = { title: "Rewards" };

export default async function RewardsPage({ searchParams }) {
  const user = await requireUser("/rewards");
  const sp = await searchParams;
  const current = periodOf();
  let status = "ok";
  let reward = null;
  let months = [];
  let progress = null;
  let period = isPeriod(sp?.period) && sp.period <= current ? sp.period : current;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      months = (await listRewards(db, { publishedOnly: true })).map((r) => r.period);
      if (!sp?.period && !months.includes(current) && months.length) period = months[0];
      [reward, progress] = await Promise.all([getReward(db, period), myRewardProgress(db, user, period)]);
      if (reward?.status !== "published") reward = null;
    } catch {
      status = "error";
    }
  }
  const won = reward?.winner?.userId === String(user.id);

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero art="rewards" label="Rewards" title="Earn recognition for real progress." lead="Each month the top-ranked eligible student wins the published reward. Every quiz and DSA point counts.">
        <Link href="/rankings" className={hero.ctaGhost}>
          <Icon name="bars" size={16} /> View rankings
        </Link>
      </PageHero>
      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {status === "ok" ? (
        reward ? (
          <section className={styles.banner} aria-labelledby="reward-title">
            <div>
              <h2 id="reward-title" className={styles.bannerTitle}>
                {reward.title}
              </h2>
              <p>{reward.description}</p>
              <a href="#eligibility" className="btn btn-accent">
                View eligibility <Icon name="arrow" size={18} />
              </a>
            </div>
            <StarArt className={styles.star} />
          </section>
        ) : (
          <StatePanel variant="empty" title="No reward announced" body={`There's no published reward for ${periodLabel(period)} yet. Points you earn still count toward the rankings.`} />
        )
      ) : null}

      {status === "ok" ? (
        <>
          <form className={styles.controls} action="/rewards">
            <label htmlFor="rw-month" className={styles.ctlLabel}>
              <Icon name="calendar" size={20} />
              <span className="visually-hidden">Month</span>
            </label>
            <select id="rw-month" name="period" className="input" defaultValue={period}>
              {[...new Set([current, ...months])].map((p) => (
                <option key={p} value={p}>
                  {periodLabel(p)}
                  {p === current ? " (this month)" : ""}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-outline btn-sm">
              Show
            </button>
          </form>

          {won ? (
            <p className={styles.won} role="status">
              <Icon name="trophy" size={20} /> You won {periodLabel(period)}&apos;s reward. We&apos;ll be in touch with next steps.
            </p>
          ) : reward?.winner ? (
            <p className={styles.note}>
              {periodLabel(period)}&apos;s reward has been awarded to {reward.winner.name}.
            </p>
          ) : null}

          <section className={styles.progress} aria-labelledby="progress-title">
            <h2 id="progress-title" className={styles.panelTitle}>
              <Icon name="bars" size={24} /> Your progress
            </h2>
            <div className={styles.progressGrid}>
              <div>
                <span className={styles.statIcon}>
                  <Icon name="trophy" size={24} />
                </span>
                <span>
                  <small>{period === current ? "Monthly rank (live)" : "Monthly rank"}</small>
                  <strong className={styles.bigNum}>{progress?.rank ?? "—"}</strong>
                </span>
              </div>
              <div>
                <span className={styles.statIcon}>
                  <Icon name="layers" size={24} />
                </span>
                <strong className={styles.midNum}>
                  {progress?.points ?? 0} <small>points</small>
                </strong>
              </div>
              <div>
                <span className={styles.statIcon}>
                  <Icon name="flag" size={24} />
                </span>
                <span className={styles.toFirst}>
                  {progress?.rank === 1 ? "You're in first place" : progress?.toFirst != null ? `${progress.toFirst} points to first place` : "Earn points to get ranked"}
                </span>
              </div>
              <Link href={`/rankings${period !== current ? `?period=${period}&scope=india` : "?scope=india"}`} className="btn btn-primary">
                View rankings <Icon name="arrow" size={18} />
              </Link>
            </div>
            {!user.collegeId ? <p className={styles.note}>Only students of verified colleges are ranked.</p> : null}
          </section>

          <div className={styles.earn}>
            <Link href="/quizzes" className={styles.earnCard}>
              <span className={styles.earnIcon}>
                <Icon name="clipboard" size={40} />
              </span>
              <span>
                <strong>Daily &amp; weekly quizzes</strong>
                <small>Attempt quizzes regularly to earn points and improve your rank.</small>
              </span>
              <Icon name="arrow" size={22} />
            </Link>
            <Link href="/dsa" className={styles.earnCard}>
              <span className={styles.earnIcon}>
                <Icon name="laptop" size={40} />
              </span>
              <span>
                <strong>Company DSA practice</strong>
                <small>Solve company-focused DSA questions to earn points and climb the rankings.</small>
              </span>
              <Icon name="arrow" size={22} />
            </Link>
          </div>

          {reward ? (
            <section id="eligibility" className={styles.panel} aria-labelledby="elig-title">
              <h2 id="elig-title" className={styles.panelTitle}>
                Eligibility
              </h2>
              <p className={styles.pre}>{reward.eligibility}</p>
              <p className={styles.note}>The top-ranked eligible student in the published {periodLabel(period)} standings is chosen after the month ends.</p>
            </section>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
