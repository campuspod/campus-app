import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { HackathonError, organizerDashboard, organizerHackathons, previewResults } from "@/lib/server/hackathons";
import { ROUND_LABELS } from "@/lib/shared/hackathon-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { ActionButton, AssignJudge } from "@/components/hackathons/OrganizerActions";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "Manage hackathon" };

const REG_LABEL = { pending: "Waiting", approved: "Approved", rejected: "Rejected" };

export default async function OrganizerHackathonPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/organizer/${id}`);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let d;
  let events;
  let preview = null;
  try {
    const db = getDb();
    [d, events] = await Promise.all([organizerDashboard(db, user, id), organizerHackathons(db, user)]);
    const previewRound = d.rounds.find((r) => r.id === sp?.preview && (r.status === "judging" || r.status === "published"));
    if (previewRound) preview = { round: previewRound, ...(await previewResults(db, user, id, previewRound.id)) };
  } catch (err) {
    if (err instanceof HackathonError && (err.status === 404 || err.status === 403)) notFound();
    return <StatePanel variant="error" />;
  }
  const pending = d.registrations.filter((r) => r.status === "pending");
  const p = d.progress;
  const pct = p && p.expected ? Math.round((p.submitted / p.expected) * 100) : 0;
  const waiting = p ? p.expected - p.submitted : 0;

  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>Organizer dashboard</h1>
        <Link href="/organizer/new" className="btn btn-primary">
          <Icon name="plus" size={20} /> Create hackathon
        </Link>
      </div>

      <form className={styles.selector} action="/organizer/switch">
        <label htmlFor="current-event" className={styles.selectorLabel}>
          Current event
        </label>
        <EventSwitcher events={events} current={d.id} />
      </form>

      <section className={styles.statusBar} aria-label="Hackathon status">
        <span className={styles.statusPill} data-status={d.status}>
          {d.status === "draft" ? "Draft" : d.status === "published" ? "Published" : "Archived"}
        </span>
        <div className={styles.inline}>
          {d.status !== "archived" ? (
            <Link href={`/organizer/${d.id}/edit`} className="btn btn-outline btn-sm">
              Edit details
            </Link>
          ) : null}
          {d.status === "published" ? (
            <Link href={`/hackathons/${d.id}`} className="btn btn-ghost btn-sm">
              View student page
            </Link>
          ) : null}
          {d.status === "draft" ? <ActionButton hackathonId={d.id} body={{ action: "publish" }} label="Publish hackathon" busyLabel="Publishing…" confirm="Publish now? Students can register once it's published." /> : null}
          {d.status !== "archived" ? <ActionButton hackathonId={d.id} body={{ action: "archive" }} label="Archive" variant="ghost" confirm="Archive this hackathon? It disappears from Discover and can't be edited." /> : null}
        </div>
      </section>

      <section className={styles.roundCard} aria-labelledby="round-progress">
        <span className={styles.bigTile}>
          <Icon name="laptop" size={34} />
        </span>
        <div className={styles.roundInfo}>
          {p ? (
            <>
              <h2 id="round-progress" className={styles.roundTitle}>
                Round {p.roundIndex} · {p.roundName} {p.status === "judging" ? "review" : ""}
              </h2>
              {p.status === "judging" ? (
                <>
                  <p>
                    {p.submitted} of {p.expected} evaluations submitted
                  </p>
                  <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Evaluations submitted">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </>
              ) : (
                <p>Open for submissions · {p.submissions} approved {p.submissions === 1 ? "team has" : "teams have"} submitted so far</p>
              )}
            </>
          ) : (
            <>
              <h2 id="round-progress" className={styles.roundTitle}>
                No active round
              </h2>
              <p className={styles.muted}>{d.status === "published" ? "Open the next round below when you're ready." : "Publish the hackathon to start running rounds."}</p>
            </>
          )}
        </div>
      </section>

      <div className={styles.split}>
        <section className={styles.card} aria-labelledby="judges-title">
          <h2 id="judges-title" className={styles.cardTitle}>
            <Icon name="people" size={26} /> Judges
          </h2>
          {d.judges.length ? (
            <ul className={styles.judgeList}>
              {d.judges.map((j) => (
                <li key={j.id}>
                  <span className={styles.personIcon}>
                    <Icon name="user" size={20} />
                  </span>
                  <span className={styles.judgeName} title={j.email}>
                    {j.name}
                  </span>
                  {p?.status === "judging" ? (
                    <span className={styles.donePill} data-done={j.done >= j.total || undefined}>
                      {j.done}/{j.total} complete
                    </span>
                  ) : (
                    <ActionButton hackathonId={d.id} body={{ action: "removeJudge", userId: j.id }} label="Remove" variant="ghost" confirm={`Remove ${j.name} as a judge?`} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>No judges assigned yet.</p>
          )}
          {d.status !== "archived" ? <AssignJudge hackathonId={d.id} /> : null}
        </section>

        <section className={styles.card} aria-labelledby="queue-title">
          <h2 id="queue-title" className={styles.cardTitle}>
            <Icon name="people" size={26} /> Registration queue
          </h2>
          {d.registrations.length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Team</th>
                  <th scope="col">Members</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {(pending.length ? pending : d.registrations).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/teams/${r.teamId}`}>{r.teamName}</Link>
                    </td>
                    <td>{r.members}</td>
                    <td>
                      {r.status === "pending" ? (
                        <span className={styles.inline}>
                          <ActionButton hackathonId={d.id} body={{ action: "approve", registrationId: r.id }} label="Approve" />
                          <ActionButton hackathonId={d.id} body={{ action: "reject", registrationId: r.id }} label="Reject" variant="outline" confirm={`Reject ${r.teamName}? Its members can then join another team.`} />
                        </span>
                      ) : (
                        <span className={styles.regStatus} data-status={r.status}>
                          {REG_LABEL[r.status]}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={styles.muted}>No teams have registered yet.</p>
          )}
          <p className={styles.muted}>
            {pending.length} waiting · {d.registrations.filter((r) => r.status === "approved").length} approved
          </p>
        </section>
      </div>

      <section className={styles.card} aria-labelledby="rounds-title">
        <h2 id="rounds-title" className={styles.cardTitle}>
          <Icon name="trophy" size={26} /> Rounds &amp; results
        </h2>
        <ol className={styles.roundList}>
          {d.rounds.map((r, i) => (
            <li key={r.id}>
              <div>
                <p className={styles.roundName}>
                  Round {i + 1} · {r.name}
                </p>
                <p className={styles.muted}>
                  Due {formatDateTime(r.dueAt)} · {ROUND_LABELS[r.status]}
                </p>
              </div>
              <div className={styles.inline}>
                {d.status === "published" && r.status === "upcoming" ? <ActionButton hackathonId={d.id} body={{ action: "round", roundId: r.id, to: "open" }} label="Open submissions" /> : null}
                {r.status === "open" ? <ActionButton hackathonId={d.id} body={{ action: "round", roundId: r.id, to: "judging" }} label="Close & start judging" confirm="Close submissions for this round and start judging?" /> : null}
                {r.status === "judging" || r.status === "published" ? (
                  <Link href={`/organizer/${d.id}?preview=${r.id}#results`} className="btn btn-primary btn-sm">
                    <Icon name="bars" size={18} /> {r.status === "published" ? "View results" : "Preview scores"}
                  </Link>
                ) : null}
                {r.status === "judging" ? (
                  <ActionButton hackathonId={d.id} body={{ action: "publishResults", roundId: r.id }} label="Publish round results" icon="megaphone" disabled={Boolean(p && p.roundId === r.id && waiting > 0)} confirm="Publish these results to all participants?" />
                ) : null}
              </div>
              {r.status === "judging" && p?.roundId === r.id && waiting > 0 ? (
                <p className={styles.waiting}>
                  <Icon name="clock" size={18} /> Waiting for {waiting} {waiting === 1 ? "evaluation" : "evaluations"}.
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      {preview ? (
        <section id="results" className={styles.card} aria-labelledby="preview-title">
          <h2 id="preview-title" className={styles.cardTitle}>
            {preview.round.status === "published" ? "Results" : "Score preview"} · {preview.round.name}
          </h2>
          <p className={styles.muted}>
            Averages across judges. {preview.submitted} of {preview.expected} evaluations in.
          </p>
          {preview.rows.length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Team</th>
                  <th scope="col">Score</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.registrationId}>
                    <td>{r.rank}</td>
                    <td>{r.teamName}</td>
                    <td>{r.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={styles.muted}>No submissions to score in this round.</p>
          )}
        </section>
      ) : null}
    </>
  );
}

function EventSwitcher({ events, current }) {
  return (
    <span className={styles.selectWrap}>
      <Icon name="calendar" size={20} className={styles.selectIcon} />
      <select id="current-event" name="id" className="input" defaultValue={current}>
        {events.map((e) => (
          <option key={e.id} value={e.id}>
            {e.title}
          </option>
        ))}
      </select>
      <button type="submit" className="btn btn-outline btn-sm">
        Switch
      </button>
    </span>
  );
}
