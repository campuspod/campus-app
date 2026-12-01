import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { collegeOverview, facultyCollegeId } from "@/lib/server/college-dashboard";
import { publishedPeriods } from "@/lib/server/rankings";
import { isPeriod, periodLabel, periodOf } from "@/lib/shared/periods";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/college/college.module.scss";

export const metadata = { title: "College dashboard" };

function Rank({ title, icon, value, extra }) {
  return (
    <section className={styles.rankCard} aria-label={title}>
      <span className={styles.rankIcon}>
        <Icon name={icon} size={34} />
      </span>
      <div className={styles.rankBody}>
        <h2 className={styles.rankTitle}>{title}</h2>
        {value}
        {extra}
      </div>
    </section>
  );
}

export default async function CollegeDashboardPage({ searchParams }) {
  const user = await requireUser("/college");
  const collegeId = facultyCollegeId(user);
  const sp = await searchParams;
  const current = periodOf();
  const period = isPeriod(sp?.period) && sp.period <= current ? sp.period : current;
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let o;
  let periods = [current];
  try {
    const db = getDb();
    [o, periods] = await Promise.all([collegeOverview(db, collegeId, period), publishedPeriods(db).then((p) => [current, ...p.filter((x) => x !== current)])]);
  } catch {
    return <StatePanel variant="error" />;
  }
  const max = Math.max(o.registered, 1);
  const bars = [
    ["Quizzes", o.participation.quizzes],
    ["DSA practice", o.participation.dsa],
    ["Hackathons", o.participation.hackathons],
  ];

  return (
    <>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>College dashboard</h1>
          <p className={styles.sub}>{o.college.name}</p>
        </div>
        <form action="/college" className={styles.period}>
          <label htmlFor="c-period" className="visually-hidden">
            Period
          </label>
          <Icon name="calendar" size={20} />
          <select id="c-period" name="period" className="input" defaultValue={period}>
            {periods.map((p) => (
              <option key={p} value={p}>
                {p === current ? "This month" : periodLabel(p)}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-outline btn-sm">
            Show
          </button>
        </form>
      </div>
      {o.live ? <span className={styles.liveTag}>Live · provisional until the month&apos;s standings are published</span> : null}
      {!o.live && !o.published ? <p className={styles.note}>Standings for {periodLabel(period)} weren&apos;t published, so ranks aren&apos;t available. Participation below is still accurate.</p> : null}

      <div className={styles.ranks}>
        <Rank
          title="Regional rank"
          icon="award"
          value={
            o.regional ? (
              <p className={styles.rankValue}>
                {o.regional.rank ? (
                  <>
                    <strong>
                      {o.regional.rank} of {o.regional.of}
                    </strong>{" "}
                    participating colleges
                  </>
                ) : (
                  <>Not ranked yet · {o.regional.of} participating colleges</>
                )}
              </p>
            ) : (
              <p className={styles.note}>{o.college.region ? "No standings for this period." : "No region set for this college yet. Ask a platform admin to set it."}</p>
            )
          }
          extra={o.college.region ? <span className={styles.regionTag}>{o.college.region}</span> : null}
        />
        <Rank
          title="India rank"
          icon="trophy"
          value={
            o.india ? (
              <p className={styles.rankValue}>
                {o.india.rank ? (
                  <>
                    <strong>
                      {o.india.rank} of {o.india.of}
                    </strong>{" "}
                    participating colleges
                  </>
                ) : (
                  <>Not ranked yet · {o.india.of} participating colleges</>
                )}
              </p>
            ) : (
              <p className={styles.note}>No standings for this period.</p>
            )
          }
        />
      </div>

      <section id="participation" className={styles.card} aria-labelledby="part-title">
        <div className={styles.cardHead}>
          <span className={styles.tile}>
            <Icon name="people" size={24} />
          </span>
          <div>
            <h2 id="part-title" className={styles.cardTitle}>
              Participation
            </h2>
            <p className={styles.note}>
              Unique students per activity · {o.registered} registered {o.registered === 1 ? "student" : "students"}
            </p>
          </div>
        </div>
        <ul className={styles.bars}>
          {bars.map(([label, n]) => (
            <li key={label}>
              <span>{label}</span>
              <span className={styles.track} role="img" aria-label={`${label}: ${n} of ${o.registered} students`}>
                <span style={{ width: `${Math.round((n / max) * 100)}%` }} />
              </span>
              <strong>{n}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section id="performance" className={styles.card} aria-labelledby="perf-title">
        <div className={styles.cardHead}>
          <span className={styles.tile}>
            <Icon name="bars" size={24} />
          </span>
          <h2 id="perf-title" className={styles.cardTitle}>
            {o.college.name} student performance
          </h2>
        </div>
        {o.students.length ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Student</th>
                <th scope="col" className={styles.num}>Quiz points</th>
                <th scope="col" className={styles.num}>DSA points</th>
                <th scope="col" className={styles.num}>Total</th>
              </tr>
            </thead>
            <tbody>
              {o.students.map((s) => (
                <tr key={s.userId}>
                  <td>{s.rank}</td>
                  <td>
                    <Link href={`/profile/${s.userId}`}>{s.name}</Link>
                  </td>
                  <td className={styles.num}>{s.quiz}</td>
                  <td className={styles.num}>{s.dsa}</td>
                  <td className={`${styles.num} ${styles.total}`}>{s.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.note}>No student points for this period yet.</p>
        )}
      </section>
    </>
  );
}
