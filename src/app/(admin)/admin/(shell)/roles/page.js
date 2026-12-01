import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { approvedColleges, listRoleHolders } from "@/lib/server/roles";
import { StatePanel } from "@/components/ui/StatePanel";
import { RoleManager } from "@/components/admin/RoleManager";
import { FacultyManager } from "@/components/admin/FacultyManager";
import styles from "../admin.module.scss";

export const metadata = { title: "Organizers & faculty" };

export default async function RolesPage() {
  await requireAdmin("/admin/roles");
  let status = "ok";
  let organizers = [];
  let faculty = [];
  let colleges = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      [organizers, faculty, colleges] = await Promise.all([listRoleHolders(db, "organizer"), listRoleHolders(db, "faculty"), approvedColleges(db)]);
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <h1 className={styles.pageTitle}>Organizers &amp; faculty</h1>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" ? (
        <>
          <section className={styles.card} aria-labelledby="org-h">
            <div className={styles.cardHead}>
              <div>
                <h2 id="org-h" className={styles.cardTitle}>Organizers</h2>
                <p className={styles.cardSub}>Create hackathons and events, and manage the ones they run. Judges are assigned per hackathon by its organizer.</p>
              </div>
            </div>
            <div className={styles.cardBody}>
              <RoleManager organizers={organizers} />
            </div>
          </section>
          <section className={styles.card} aria-labelledby="fac-h">
            <div className={styles.cardHead}>
              <div>
                <h2 id="fac-h" className={styles.cardTitle}>Faculty</h2>
                <p className={styles.cardSub}>See the college dashboard for exactly one college: ranks, participation and student performance.</p>
              </div>
            </div>
            <div className={styles.cardBody}>
              <FacultyManager faculty={faculty} colleges={colleges} />
            </div>
          </section>
        </>
      ) : null}
    </>
  );
}
