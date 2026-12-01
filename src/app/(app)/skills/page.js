import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { skillOverview } from "@/lib/server/mastery";
import { MISTAKE_LABELS, STATUS_LABELS } from "@/lib/shared/mastery";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { PageHero } from "@/components/app/PageHero";
import h from "@/components/hackathons/hackathons.module.scss";
import styles from "@/components/skills/skills.module.scss";

export const metadata = { title: "My Skills" };

const SOURCE_NOTE = "Built from your submitted daily quizzes and Company DSA submissions. Learning checkpoints show answers, so they count as practice only.";

function Readiness({ r }) {
  return (
    <section className={`${styles.card} ${styles.readiness}`} aria-labelledby="readiness-title">
      <div className={styles.readinessTop}>
        <h2 id="readiness-title" className={styles.heading}>
          Readiness coverage
        </h2>
        <p className={styles.index}>
          {r.index === null ? (
            <>Overall index hidden until 70% coverage, including DSA and programming. Now: {r.coverage}%</>
          ) : (
            <>
              <strong>{r.index}</strong> / 100{r.provisional ? ` · provisional, ${r.coverage}% covered` : ""}
            </>
          )}
        </p>
      </div>
      <ul className={styles.bars}>
        {r.rows.map((c) => (
          <li key={c.key} className={styles.bar}>
            <span className={styles.barHead}>
              <span>
                {c.label} <span className={styles.muted}>({c.weight}%)</span>
              </span>
              <span>{c.score === null ? "No evidence" : `${c.score}`}</span>
            </span>
            <span className={styles.track} aria-hidden="true">
              <span className={styles.fill} style={{ width: `${c.score ?? 0}%`, display: "block" }} />
            </span>
          </li>
        ))}
      </ul>
      <p className={styles.muted}>Aptitude, communication, projects and résumé aren&apos;t assessed here yet. This is a learning signal, never a chance of being hired.</p>
    </section>
  );
}

function SkillRow({ s }) {
  const mistakes = Object.entries(s.mistakes);
  return (
    <li className={`${styles.card} ${styles.row}`}>
      <div className={styles.rowHead}>
        <h3 className={styles.skill}>{s.label}</h3>
        <span className={styles.badge} data-status={s.status}>
          {STATUS_LABELS[s.status]}
        </span>
        {s.status !== "unknown" ? <span className={styles.muted}>Confidence: {s.confidence}</span> : null}
      </div>
      <p className={styles.reason}>{s.reason}</p>
      <p className={styles.meta}>
        <span>
          {s.correctItems}/{s.items} independent items correct
        </span>
        {s.practice ? <span>{s.practice} practice</span> : null}
        {s.unknown ? <span>{s.unknown} unanswered (not scored)</span> : null}
        {s.lastAt ? <span>Last evidence {formatDateTime(s.lastAt)}</span> : null}
        {s.reviewDue ? <span>Review due {formatDateTime(s.reviewDue)}</span> : null}
      </p>
      {mistakes.length ? (
        <p className={styles.mistakes}>
          DSA mistakes: {mistakes.map(([k, n]) => `${MISTAKE_LABELS[k] || k} ×${n}`).join(" · ")}
        </p>
      ) : null}
    </li>
  );
}

export default async function SkillsPage() {
  const user = await requireUser("/skills");
  let status = "ok";
  let data = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      data = await skillOverview(getDb(), user.id);
    } catch {
      status = "error";
    }
  }

  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero art="skills" label="My Skills" title="What you've shown you can do on your own." lead={SOURCE_NOTE} />

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {status === "ok" && !data.skills.length ? (
        <StatePanel
          variant="empty"
          title="No skill evidence yet"
          body="Submit a daily quiz or a Company DSA problem. Your skills appear here from your own answers. Nothing is estimated before that."
          action={{ href: "/quizzes", label: "Go to Daily Quizzes" }}
        />
      ) : null}

      {status === "ok" && data.skills.length ? (
        <>
          <Readiness r={data.readiness} />
          <section className={styles.section} aria-labelledby="skills-title">
            <h2 id="skills-title" className={styles.heading}>
              Skills ({data.skills.length})
            </h2>
            <ul className={styles.list}>
              {data.skills.map((s) => (
                <SkillRow key={s.key} s={s} />
              ))}
            </ul>
            <p className={styles.muted}>
              Model {data.model}: a starting estimate (Bayesian knowledge tracing with default settings), not yet calibrated on Campus Pod data.
              {data.unmapped ? ` ${data.unmapped} quiz attempt${data.unmapped === 1 ? "" : "s"} had no recognised skill and aren't counted.` : ""}
            </p>
          </section>
        </>
      ) : null}
    </main>
  );
}
