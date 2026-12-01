import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { myHackathons } from "@/lib/server/hackathons";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { SubmitRound } from "@/components/hackathons/StudentActions";
import { HackathonTabs } from "@/components/hackathons/HackathonTabs";
import styles from "@/components/hackathons/hackathons.module.scss";
import { PageHero } from "@/components/app/PageHero";

export const metadata = { title: "My Hackathon" };

const STEP = { published: "Completed", open: "Current", judging: "Judging", upcoming: "Upcoming" };

export default async function MyHackathonPage({ searchParams }) {
  const user = await requireUser("/hackathons/my");
  const sp = await searchParams;
  let status = "ok";
  let list = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      list = await myHackathons(getDb(), user.id);
    } catch {
      status = "error";
    }
  }
  const h = list.find((x) => x.hackathonId === sp?.h) || list[0];
  const current = h?.rounds.find((r) => r.id === h.currentRoundId) || null;
  const currentIndex = current ? h.rounds.indexOf(current) + 1 : 0;
  const isOpen = current?.status === "open" && new Date(current.dueAt) > new Date();

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero art="hackathons" label="Hackathons" title="Your hackathons." lead="Registrations, submissions and results for every hackathon you have joined." />
      <HackathonTabs active="my" />
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !h ? (
        <StatePanel variant="empty" title="You're not in a hackathon yet" body="Find an open hackathon and register your team, or join a team that's registered." action={{ href: "/hackathons", label: "Discover hackathons" }} />
      ) : null}

      {h ? (
        <>
          {list.length > 1 ? (
            <nav className={styles.switcher} aria-label="Your hackathons">
              {list.map((x) => (
                <Link key={x.hackathonId} href={`/hackathons/my?h=${x.hackathonId}`} aria-current={x.hackathonId === h.hackathonId ? "page" : undefined}>
                  {x.title}
                </Link>
              ))}
            </nav>
          ) : null}
          <div className={styles.myHead}>
            <h2 className={styles.myTitle}>{h.title}</h2>
            <span className={styles.regBadge} data-status={h.registration.status}>
              <Icon name="check" size={18} /> {h.registration.status === "approved" ? "Registered" : "Waiting for approval"}
            </span>
          </div>
          <p className={styles.myMeta}>
            <span>
              <Icon name="pin" size={18} /> {h.location}
            </span>
            <Link href={`/teams/${h.registration.teamId}`}>
              <Icon name="people" size={18} /> {h.registration.teamName}
            </Link>
          </p>

          <div className={styles.myGrid}>
            <div className={styles.myMain}>
              <ol className={styles.stepper} aria-label="Rounds">
                {h.rounds.map((r) => (
                  <li key={r.id} data-status={r.status} aria-current={r.id === h.currentRoundId ? "step" : undefined}>
                    <span className={styles.stepDot}>{r.status === "published" ? <Icon name="check" size={16} /> : null}</span>
                    <strong>{r.name}</strong>
                    <span className={r.id === h.currentRoundId ? styles.stepCurrent : styles.stepLabel}>{r.id === h.currentRoundId && r.status === "upcoming" ? "Next" : STEP[r.status]}</span>
                  </li>
                ))}
              </ol>

              <section className={styles.roundPanel} aria-labelledby="round-title">
                {current ? (
                  <>
                    <h2 id="round-title" className={styles.roundTitle}>
                      Round {currentIndex} · {current.name}
                    </h2>
                    {current.brief ? <p>{current.brief}</p> : null}
                    <p className={styles.due}>
                      <Icon name="clock" size={18} /> Due: {formatDateTime(current.dueAt)} IST
                    </p>
                    {h.registration.status !== "approved" ? (
                      <p className={styles.note}>Submissions open once the organizer approves your team.</p>
                    ) : isOpen ? (
                      <SubmitRound hackathonId={h.hackathonId} round={current} uploadsReady={isReady("uploads")} />
                    ) : current.status === "upcoming" ? (
                      <p className={styles.note}>This round hasn't opened yet.</p>
                    ) : (
                      <p className={styles.note}>{current.submission ? "Submitted. Judges are reviewing this round." : "This round is closed for submissions."}</p>
                    )}
                    {current.submission ? (
                      <p className={styles.muted}>Last submitted {formatDateTime(current.submission.submittedAt)}</p>
                    ) : null}
                  </>
                ) : (
                  <h2 id="round-title" className={styles.roundTitle}>
                    All rounds complete
                  </h2>
                )}
                <h2 className={styles.teamTitle}>Your team</h2>
                <ul className={styles.teamRow}>
                  {h.team.map((m) => (
                    <li key={m.id}>
                      <Avatar name={m.name} image={m.image} size={44} />
                      <span>{m.name.split(" ")[0]}</span>
                      {m.lead ? <span className={styles.lead}>Lead</span> : null}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className={styles.mySide}>
              <section className={styles.panel} aria-labelledby="live-title">
                <h2 id="live-title" className={styles.panelTitle}>
                  Live scores
                </h2>
                {h.scores ? (
                  <>
                    <p className={styles.muted}>
                      Round {h.scores.roundIndex} · Published scores
                    </p>
                    <table className={styles.scoreTable}>
                      <thead>
                        <tr>
                          <th scope="col">#</th>
                          <th scope="col">Team</th>
                          <th scope="col">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {h.scores.standings.map((s) => (
                          <tr key={s.registrationId} data-mine={s.registrationId === h.registration.id || undefined}>
                            <td>{s.rank}</td>
                            <td>{s.teamName}</td>
                            <td>{s.total}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                ) : (
                  <p className={styles.muted}>Scores appear here after the organizer publishes a round.</p>
                )}
              </section>
              {h.scores?.mine ? (
                <section className={styles.panel} aria-labelledby="breakdown-title">
                  <h2 id="breakdown-title" className={styles.panelTitle}>
                    Your score breakdown
                  </h2>
                  <ul className={styles.breakdown}>
                    {h.criteria.map((c) => (
                      <li key={c.id}>
                        <span>{c.name}</span>
                        <span>
                          {h.scores.mine[c.id] ?? 0}/{c.max}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {h.scores?.feedback?.length ? (
                <section className={styles.panel} aria-labelledby="feedback-title">
                  <h2 id="feedback-title" className={styles.panelTitle}>
                    Judge feedback
                  </h2>
                  {h.scores.feedback.map((f, i) => (
                    <p key={i} className={styles.feedback}>
                      {f}
                    </p>
                  ))}
                </section>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </main>
  );
}
