import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { activeSession, availableSkills, getSession, recentSessions, roundCounts } from "@/lib/server/interviews";
import { formatDateTime } from "@/lib/shared/format";
import { RUBRIC } from "@/lib/shared/interview";
import { StatePanel } from "@/components/ui/StatePanel";
import { PageHero } from "@/components/app/PageHero";
import { InterviewSession, InterviewStart } from "@/components/interview/InterviewRunner";
import h from "@/components/hackathons/hackathons.module.scss";
import styles from "@/components/interview/interview.module.scss";

export const metadata = { title: "Interview Practice" };

const ID = /^[a-f0-9]{24}$/;

export default async function InterviewPage({ searchParams }) {
  const user = await requireUser("/interview");
  const sp = await searchParams;
  let status = "ok";
  let data = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      const [active, tech, hr, recent] = await Promise.all([activeSession(db, user.id), availableSkills(db, user, "technical"), availableSkills(db, user, "hr"), recentSessions(db, user.id)]);
      const counts = await roundCounts(db, user);
      let viewing = null;
      if (typeof sp?.session === "string" && ID.test(sp.session)) viewing = await getSession(db, user.id, sp.session).catch(() => null);
      data = { active, viewing, skillsByRound: { technical: tech, hr }, counts, recent };
    } catch {
      status = "error";
    }
  }
  const current = data?.viewing || data?.active;

  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero
        art="interview"
        label="Interview Practice"
        title="Practise answering like it's the real round."
        lead="Write your answers, then compare them with the key points and score yourself on a clear rubric."
      />

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {status === "ok" ? (
        <p className={styles.off} role="note">
          AI feedback isn&apos;t set up yet, so you score yourself using the rubric. Nothing here is a hiring prediction.
        </p>
      ) : null}

      {status === "ok" && current ? (
        <section className={styles.section} aria-labelledby="session-title">
          <h2 id="session-title" className={styles.heading}>
            {current.status === "started" ? "Your practice round" : "Round review"}
          </h2>
          <InterviewSession key={`${current.id}-${current.status}`} session={current} />
          {data.viewing && data.viewing.status !== "started" ? <Link href="/interview">Back to practice</Link> : null}
        </section>
      ) : null}

      {status === "ok" && !current ? (
        data.counts.technical + data.counts.hr ? (
          <section className={`${styles.card} ${styles.section}`} aria-labelledby="start-title">
            <h2 id="start-title" className={styles.heading}>
              Start a practice round
            </h2>
            <p className={styles.meta}>
              Up to 3 questions, about 25 minutes. Rubric: {RUBRIC.map((d) => d.label).join(", ")}.
            </p>
            <InterviewStart skillsByRound={data.skillsByRound} counts={data.counts} />
          </section>
        ) : (
          <StatePanel variant="empty" title="No interview questions yet" body="Practice questions appear here when the Campus Pod team publishes them." />
        )
      ) : null}

      {status === "ok" && data.recent.length ? (
        <section className={styles.section} aria-labelledby="past-title">
          <h2 id="past-title" className={styles.heading}>
            Past rounds
          </h2>
          <ul className={styles.history}>
            {data.recent.map((r) => (
              <li key={r.id} className={styles.historyRow}>
                <Link href={`/interview?session=${r.id}`}>
                  {r.round === "hr" ? "HR" : "Technical"} · {formatDateTime(r.startedAt)}
                </Link>
                <span className={styles.meta}>
                  {r.status === "self_scored"
                    ? `Self-assessed: ${Object.entries(r.avg)
                        .filter(([, v]) => v !== null)
                        .map(([k, v]) => `${RUBRIC.find((d) => d.key === k)?.label} ${v}/4`)
                        .join(" · ")}`
                    : "Not scored yet"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
