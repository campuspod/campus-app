import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { revisionView } from "@/lib/server/revision";
import { formatDateTime } from "@/lib/shared/format";
import { DAILY_CAP } from "@/lib/shared/revision";
import { StatePanel } from "@/components/ui/StatePanel";
import { PageHero } from "@/components/app/PageHero";
import { RecallCard } from "@/components/revision/RecallCard";
import h from "@/components/hackathons/hackathons.module.scss";
import styles from "@/components/revision/revision.module.scss";

export const metadata = { title: "Revision" };

export default async function RevisionPage() {
  const user = await requireUser("/revision");
  let status = "ok";
  let data = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      data = await revisionView(getDb(), user.id);
    } catch {
      status = "error";
    }
  }

  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero
        art="revision"
        label="Revision"
        title="Bring back what you've solved, before it fades."
        lead="Questions you answered and problems you submitted return after 1, 3, 7, 14 and 30 days. A miss brings it back tomorrow."
      />

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {status === "ok" && !data.total ? (
        <StatePanel
          variant="empty"
          title="Nothing to revise yet"
          body="Answer a daily quiz or submit a Company DSA problem. Those items come back here when they're due."
          action={{ href: "/quizzes", label: "Go to Daily Quizzes" }}
        />
      ) : null}

      {status === "ok" && data.total && !data.items.length ? (
        <StatePanel
          variant="empty"
          title="You're all caught up"
          body={data.nextDue ? `The next item is due ${formatDateTime(data.nextDue)}.` : "Nothing is due right now."}
        />
      ) : null}

      {status === "ok" && data.items.length ? (
        <section className={styles.section} aria-labelledby="due-title">
          <h2 id="due-title" className={styles.heading}>
            Due now ({data.items.length})
          </h2>
          <p className={styles.summary}>
            Answer from memory; the answer appears only after you check.
            {data.waiting ? ` ${data.waiting} more are waiting. They stay due and show up after today's ${DAILY_CAP}.` : ""}
            {data.upcomingWeek ? ` ${data.upcomingWeek} more come due this week.` : ""}
          </p>
          <ul className={styles.list}>
            {data.items.map((it) => (
              <li key={it.item} className={styles.card}>
                {it.kind === "quiz" ? (
                  <RecallCard item={it} />
                ) : (
                  <div className={styles.dsaRow}>
                    <div>
                      <h3 className={styles.dsaTitle}>{it.title}</h3>
                      <p className={styles.source}>
                        {it.skill}
                        {it.difficulty ? ` · ${it.difficulty}` : ""} · last {it.lastCorrect ? "accepted" : "not accepted"} {formatDateTime(it.last)}
                      </p>
                    </div>
                    <Link href={`/dsa/${it.problemId}`} className="btn btn-outline">
                      Solve again
                    </Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
