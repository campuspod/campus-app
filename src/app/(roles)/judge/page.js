import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { judgeAssignments } from "@/lib/server/hackathons";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Scorecard } from "@/components/hackathons/Scorecard";
import styles from "@/components/hackathons/judge.module.scss";

export const metadata = { title: "Judge dashboard" };

const STATE = { submitted: "Submitted", draft: "In progress" };

export default async function JudgePage({ searchParams }) {
  const user = await requireUser("/judge");
  const sp = await searchParams;
  let status = "ok";
  let items = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      items = await judgeAssignments(getDb(), user.id);
    } catch {
      status = "error";
    }
  }
  const selected = items.find((i) => i.submissionId === sp?.sub) || items.find((i) => i.evaluation?.status !== "submitted") || items[0];
  const first = items[0];
  const done = items.filter((i) => i.evaluation?.status === "submitted").length;

  return (
    <>
      <h1 className={styles.title}>Judge dashboard</h1>
      {first ? (
        <p className={styles.context}>
          <span className={styles.trophy}>
            <Icon name="trophy" size={20} />
          </span>
          <strong>
            {first.hackathonTitle} · Round {first.roundIndex}
          </strong>
          <span className={styles.sep}>
            Judge: <strong>{user.name || user.email}</strong>
          </span>
        </p>
      ) : null}
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !items.length ? (
        <StatePanel variant="empty" title="Nothing to judge right now" body="Submissions appear here when an organizer assigns you to a hackathon and a round moves to judging." />
      ) : null}
      {items.length ? (
        <div className={styles.layout}>
          <section className={styles.list} aria-labelledby="assigned-title">
            <h2 id="assigned-title" className={styles.listTitle}>
              Assigned submissions
            </h2>
            <p className={styles.muted}>
              {done} of {items.length} submitted
            </p>
            <ul>
              {items.map((i) => (
                <li key={i.submissionId}>
                  <Link href={`/judge?sub=${i.submissionId}`} className={styles.item} aria-current={i.submissionId === selected?.submissionId ? "true" : undefined}>
                    <span className={styles.itemIcon}>
                      <Icon name="code" size={20} />
                    </span>
                    <span className={styles.itemText}>
                      <strong>{i.teamName}</strong>
                      <span>
                        {i.hackathonTitle} · {i.roundName}
                      </span>
                    </span>
                    <span className={styles.state} data-state={i.evaluation?.status || "new"}>
                      {STATE[i.evaluation?.status] || "Not started"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {selected ? <Scorecard key={selected.submissionId} item={selected} /> : null}
        </div>
      ) : null}
    </>
  );
}
