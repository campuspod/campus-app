import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady, SERVICE_MESSAGES } from "@/lib/server/readiness";
import { latestSprintForDeliverable } from "@/lib/server/sprints";
import { StatePanel } from "@/components/ui/StatePanel";
import { SprintDeliverable } from "@/components/learning/SprintDeliverable";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "Sprint deliverable", robots: { index: false, follow: false } };

export default async function DeliverablePage() {
  const user = await requireUser("/learning/sprint/deliverable");
  const head = (
    <>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/learning">Personalized Learning</Link> <span aria-hidden="true">/</span> <span aria-current="page">Deliverable</span>
      </nav>
      <h1 className={styles.title}>Sprint deliverable</h1>
    </>
  );
  if (!isReady("learning")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {head}
        <StatePanel variant="unconfigured" body={SERVICE_MESSAGES.learning} />
      </main>
    );
  }
  let sprint = null;
  try {
    sprint = await latestSprintForDeliverable(getDb(), user.id);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {head}
        <StatePanel variant="error" />
      </main>
    );
  }
  return (
    <main id="main" className={styles.page} data-themed="true">
      {head}
      {sprint ? (
        <>
          <p className={styles.lead}>
            {sprint.roleLabel} · Day 7. Finish with one piece of work you can walk an interviewer through. You can open this any time during the sprint.
          </p>
          <SprintDeliverable sprint={sprint} />
        </>
      ) : (
        <StatePanel variant="empty" title="No active sprint" body="Start a 7-day Placement Sprint to get a deliverable." action={{ href: "/learning", label: "Start a sprint" }} />
      )}
    </main>
  );
}
