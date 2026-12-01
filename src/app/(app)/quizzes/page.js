import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { quizHubView } from "@/lib/server/quizzes";
import { studentStandings } from "@/lib/server/rankings";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { QuizHeroArt } from "@/components/quizzes/QuizHeroArt";
import styles from "@/components/quizzes/quiz-hub.module.scss";

export const metadata = { title: "Quiz hub" };

const NUMBER_FMT = new Intl.NumberFormat("en-IN");
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

function fmtNum(n) {
  return NUMBER_FMT.format(Number(n) || 0);
}

const SUBJECT_TILES = [
  { label: "DSA", icon: "code", href: "/practice?skill=data-structures" },
  { label: "DBMS", icon: "database", href: "/practice?skill=dbms" },
  { label: "OOPs", icon: "layers", href: "/practice?skill=oop" },
  { label: "CN", icon: "globe", href: "/practice?skill=networking" },
  { label: "OS", icon: "cpu", href: "/practice?skill=os" },
  { label: "More", icon: "grid", href: "/practice" },
];

function ChallengeCard({ quiz, kind }) {
  const isDaily = kind === "daily";
  const title = isDaily ? "Daily Quiz" : "Weekly Quiz";
  const sub = quiz
    ? `${quiz.topic} · ${quiz.questionCount} ${quiz.questionCount === 1 ? "question" : "questions"} · ${quiz.durationMin} min`
    : isDaily
      ? "A quick challenge to keep you consistent."
      : "A deeper test to measure your learning.";

  let action = null;
  if (quiz) {
    if (quiz.attempt?.status === "submitted") {
      action = (
        <Link href={`/quizzes/${quiz.id}/review`} className={isDaily ? styles.btnPrimary : styles.btnOutline}>
          Review ({quiz.attempt.score}/{quiz.attempt.total}) <Icon name="arrow" size={14} />
        </Link>
      );
    } else if (quiz.attempt) {
      action = (
        <Link href={`/quizzes/${quiz.id}`} className={isDaily ? styles.btnPrimary : styles.btnOutline}>
          Continue <Icon name="arrow" size={14} />
        </Link>
      );
    } else {
      action = (
        <Link href={`/quizzes/${quiz.id}`} className={isDaily ? styles.btnPrimary : styles.btnOutline}>
          {isDaily ? "Start Quiz" : "View Details"} <Icon name="arrow" size={14} />
        </Link>
      );
    }
  } else {
    action = <span className={styles.statusTag}>No open quiz</span>;
  }

  return (
    <section className={styles.challengeCard} data-kind={kind} aria-labelledby={`${kind}-title`}>
      <div className={styles.challengeLeft}>
        <span className={styles.challengeIcon}>
          <Icon name={isDaily ? "bolt" : "calendar"} size={20} />
        </span>
        <div className={styles.challengeMeta}>
          <h2 id={`${kind}-title`} className={styles.challengeTitle}>
            {title}
          </h2>
          <p className={styles.challengeSub}>{sub}</p>
        </div>
      </div>
      {action}
    </section>
  );
}

export default async function QuizHubPage({ searchParams }) {
  const user = await requireUser("/quizzes");
  const sp = await searchParams;
  const showAll = sp?.all === "1";

  let status = "ok";
  let data = null;
  let performers = [];

  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      const [hubRes, standingsRes] = await Promise.all([
        quizHubView(db, user.id),
        studentStandings(db, user, { scope: "india", limit: 3 }),
      ]);
      data = hubRes;
      performers = standingsRes?.rows || [];
    } catch {
      status = "error";
    }
  }

  const accuracyPct = data?.progress?.accuracy ?? 0;
  const r = 31;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - Math.min(100, Math.max(0, accuracyPct)) / 100);
  const visibleRecent = data ? (showAll ? data.recent : data.recent.slice(0, 4)) : [];

  return (
    <main id="main" className={styles.page} data-themed="true">
      <section className={styles.hero} aria-label="Quiz Hub overview">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Quiz Hub</p>
          <h1 className={styles.title}>Practice. Compete. Improve.</h1>
          <p className={styles.lead}>Daily &amp; weekly quizzes to sharpen your skills and track your growth.</p>
        </div>
        <QuizHeroArt />
      </section>

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {data ? (
        <>
          <div className={styles.challengeGrid}>
            <ChallengeCard quiz={data.daily} kind="daily" />
            <ChallengeCard quiz={data.weekly} kind="weekly" />
          </div>

          <div className={styles.splitRow}>
            <section className={styles.card} aria-labelledby="subjects-title">
              <div className={styles.cardHead}>
                <h2 id="subjects-title" className={styles.cardTitle}>
                  Practice by Subject
                </h2>
                <Link href="/practice" className={styles.headLink}>
                  View All <Icon name="arrow" size={14} />
                </Link>
              </div>
              <nav className={styles.subjectGrid} aria-label="Practice subjects">
                {SUBJECT_TILES.map((s) => (
                  <Link key={s.label} href={s.href} className={styles.subjectTile}>
                    <Icon name={s.icon} size={20} />
                    <span>{s.label}</span>
                  </Link>
                ))}
              </nav>
            </section>

            <section className={styles.card} aria-labelledby="progress-title">
              <div className={styles.cardHead}>
                <h2 id="progress-title" className={styles.cardTitle}>
                  Your Progress
                </h2>
                <span className={styles.scopeHint}>This Month</span>
              </div>

              <div className={styles.progressBody}>
                <div className={styles.ringWrap} aria-label={`Accuracy ${accuracyPct}%`}>
                  <svg className={styles.ringSvg} viewBox="0 0 78 78" aria-hidden="true">
                    <circle className={styles.ringTrack} cx="39" cy="39" r={r} />
                    <circle
                      className={styles.ringFill}
                      cx="39"
                      cy="39"
                      r={r}
                      strokeDasharray={circ}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <span className={styles.ringValue}>{accuracyPct}%</span>
                </div>

                <div className={styles.progressStats}>
                  <div className={styles.pStat}>
                    <span className={styles.pNum}>{fmtNum(data.progress.completed)}</span>
                    <span className={styles.pLbl}>Quizzes</span>
                  </div>
                  <div className={styles.pStat}>
                    <span className={styles.pNum}>
                      {data.progress.accuracy == null ? "0%" : `${data.progress.accuracy}%`}
                    </span>
                    <span className={styles.pLbl}>Accuracy</span>
                  </div>
                  <div className={styles.pStat}>
                    <span className={styles.pNum}>{fmtNum(data.progress.points)}</span>
                    <span className={styles.pLbl}>Points</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className={styles.splitRow}>
            <section className={styles.card} aria-labelledby="recent-title">
              <div className={styles.cardHead}>
                <h2 id="recent-title" className={styles.cardTitle}>
                  Recent Attempts
                </h2>
                {data.recent.length > 4 ? (
                  <Link href={showAll ? "/quizzes" : "/quizzes?all=1"} className={styles.headLink}>
                    {showAll ? "Show less" : "View All"} <Icon name="arrow" size={14} />
                  </Link>
                ) : (
                  <Link href="/practice" className={styles.headLink}>
                    Practice <Icon name="arrow" size={14} />
                  </Link>
                )}
              </div>

              {visibleRecent.length ? (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th scope="col">Quiz</th>
                        <th scope="col">Type</th>
                        <th scope="col">Score</th>
                        <th scope="col">Accuracy</th>
                        <th scope="col">Points</th>
                        <th scope="col">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRecent.map((a) => (
                        <tr key={a.quizId}>
                          <td>
                            <Link href={`/quizzes/${a.quizId}/review`} className={styles.quizLink}>
                              <span className={styles.quizMiniIcon} aria-hidden="true">
                                <Icon name={a.kind === "weekly" ? "calendar" : "code"} size={14} />
                              </span>
                              <span>{a.title}</span>
                            </Link>
                          </td>
                          <td>
                            <span className={styles.typeBadge} data-kind={a.kind}>
                              {a.kind}
                            </span>
                          </td>
                          <td className={styles.numCell}>
                            {a.score} / {a.total}
                          </td>
                          <td className={styles.numCell}>{a.accuracy}%</td>
                          <td>
                            <span className={styles.ptsText}>+{fmtNum(a.points)}</span>
                          </td>
                          <td>{dateFmt.format(new Date(a.submittedAt))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={styles.emptyInline}>
                  Your completed quizzes will appear here. Start an open Daily or Weekly quiz above to record your first attempt.
                </p>
              )}
            </section>

            <section className={styles.card} aria-labelledby="performers-title">
              <div className={styles.cardHead}>
                <h2 id="performers-title" className={styles.cardTitle}>
                  Top Performers
                </h2>
                <Link href="/rankings" className={styles.headLink}>
                  View Rankings <Icon name="arrow" size={14} />
                </Link>
              </div>

              {performers.length ? (
                <ul className={styles.perfList}>
                  {performers.map((p) => (
                    <li key={p.userId} className={styles.perfRow}>
                      <span className={styles.medal} data-rank={p.rank <= 3 ? p.rank : undefined}>
                        {p.rank}
                      </span>
                      <Avatar name={p.name} image={p.image} size={28} />
                      <Link href={`/profile/${p.userId}`} className={styles.perfName}>
                        {p.name}
                      </Link>
                      <span className={styles.perfPts}>{fmtNum(p.points)} pts</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.emptyInline}>
                  No monthly standings yet. Earn quiz or DSA points to claim a spot on the leaderboard.
                </p>
              )}
            </section>
          </div>
        </>
      ) : null}
    </main>
  );
}
