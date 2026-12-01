import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { facultyCollegeId } from "@/lib/server/college-dashboard";
import { CSV_COLUMNS, cohortFunnel, upcomingDeadlines, verificationQueue } from "@/lib/server/placement";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { DrivesImport } from "@/components/college/DrivesImport";
import { VerificationQueue } from "@/components/college/VerificationQueue";
import styles from "@/components/college/placement.module.scss";

export const metadata = { title: "Placement" };

const show = (v) => (v === "suppressed" ? "Hidden" : v);

export default async function PlacementPage() {
  const user = await requireUser("/college/placement");
  const collegeId = facultyCollegeId(user);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let data;
  try {
    const db = getDb();
    const [funnel, deadlines, requests] = await Promise.all([cohortFunnel(db, collegeId), upcomingDeadlines(db, collegeId), verificationQueue(db, collegeId)]);
    data = { funnel, deadlines, requests };
  } catch {
    return <StatePanel variant="error" />;
  }
  const { funnel } = data;

  return (
    <main id="main" className={styles.page}>
      <section className={styles.card} aria-labelledby="req-title">
        <h2 id="req-title" className={styles.title}>
          Verification requests ({data.requests.length})
        </h2>
        <p className={styles.muted}>Students asked you to confirm these stages. Verify only with evidence you have seen. Your name and the date are recorded.</p>
        <VerificationQueue requests={data.requests} />
      </section>

      <section className={styles.card} aria-labelledby="funnel-title">
        <h2 id="funnel-title" className={styles.title}>
          Application funnel
        </h2>
        <p className={styles.muted}>
          {funnel.students} registered student{funnel.students === 1 ? "" : "s"} · {show(funnel.tracking)} tracking applications. Self-reported unless verified. Counts from 1 to 9 show as “&lt;10”
          and one more cell may be hidden so individuals can&apos;t be identified.
        </p>
        <ul className={styles.funnel}>
          {funnel.stages.map((s) => (
            <li key={s.value} className={styles.stage}>
              <span>{s.label}</span>
              <span className={styles.stageCount}>{show(funnel.totals[s.value])}</span>
              <span className={styles.muted}>{show(funnel.verified[s.value])} verified</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card} aria-labelledby="dl-title">
        <h2 id="dl-title" className={styles.title}>
          Closing in the next 14 days
        </h2>
        {data.deadlines.length ? (
          <ul className={styles.deadlines}>
            {data.deadlines.map((d) => (
              <li key={d.id}>
                <span>
                  <strong>{d.title}</strong> · {d.organization}
                  {d.collegeOnly ? " · your college" : ""}
                </span>
                <span className={styles.muted}>
                  Apply by {formatDateTime(d.endsAt)} · {show(d.tracking)} tracking
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No drives close in the next 14 days.</p>
        )}
      </section>

      <section className={styles.card} aria-labelledby="imp-title">
        <h2 id="imp-title" className={styles.title}>
          Import drives (CSV)
        </h2>
        <p className={styles.muted}>Drives you import are published for your college&apos;s students only, with their official source link. Preview first: nothing is saved until every row is valid.</p>
        <DrivesImport columns={CSV_COLUMNS} />
      </section>
    </main>
  );
}
