import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { collegeRankTables, facultyCollegeId } from "@/lib/server/college-dashboard";
import { isPeriod, periodLabel, periodOf } from "@/lib/shared/periods";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/components/college/college.module.scss";

export const metadata = { title: "College rankings" };

function Table({ rows, mine }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">College</th>
          <th scope="col" className={styles.num}>Students ranked</th>
          <th scope="col" className={styles.num}>Points</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={String(r.collegeId)} data-mine={String(r.collegeId) === mine || undefined}>
            <td>{r.rank}</td>
            <td>{r.name}</td>
            <td className={styles.num}>{r.students}</td>
            <td className={`${styles.num} ${styles.total}`}>{r.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function CollegeRankingsPage({ searchParams }) {
  const user = await requireUser("/college/rankings");
  const collegeId = facultyCollegeId(user);
  const sp = await searchParams;
  const period = isPeriod(sp?.period) && sp.period <= periodOf() ? sp.period : periodOf();
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let t;
  try {
    t = await collegeRankTables(getDb(), collegeId, period);
  } catch {
    return <StatePanel variant="error" />;
  }
  return (
    <>
      <h1 className={styles.title}>College rankings</h1>
      <p className={styles.sub}>{period === periodOf() ? "This month (live)" : periodLabel(period)}</p>
      {!t.published ? (
        <StatePanel variant="empty" title="Not published" body={`Standings for ${periodLabel(period)} weren't published.`} />
      ) : (
        <>
          <section className={styles.card} aria-labelledby="reg-title">
            <h2 id="reg-title" className={styles.cardTitle}>
              {t.region ? `${t.region} colleges` : "Region"}
            </h2>
            {t.region ? (
              t.regional.length ? <Table rows={t.regional} mine={collegeId} /> : <p className={styles.note}>No participating colleges in this region yet.</p>
            ) : (
              <p className={styles.note}>No region set for your college yet. Ask a platform admin to set it.</p>
            )}
          </section>
          <section className={styles.card} aria-labelledby="india-title">
            <h2 id="india-title" className={styles.cardTitle}>
              India
            </h2>
            {t.india.length ? <Table rows={t.india} mine={collegeId} /> : <p className={styles.note}>No participating colleges yet.</p>}
          </section>
        </>
      )}
    </>
  );
}
