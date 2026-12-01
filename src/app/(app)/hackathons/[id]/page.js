import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getHackathonView } from "@/lib/server/hackathons";
import { HACKATHON_MODES, ROUND_LABELS, teamSizeLabel, totalMax } from "@/lib/shared/hackathon-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { RegisterTeam } from "@/components/hackathons/StudentActions";
import { HackathonTabs } from "@/components/hackathons/HackathonTabs";
import styles from "@/components/hackathons/hackathons.module.scss";

export const metadata = { title: "Hackathon" };

const REG = { pending: "Waiting for organizer approval", approved: "Registered", rejected: "Not approved" };

export default async function HackathonDetailPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/hackathons/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let h;
  try {
    h = await getHackathonView(getDb(), user, id);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!h) notFound();
  const open = h.status === "published" && new Date(h.registrationClosesAt) > new Date();

  return (
    <main id="main" className={styles.page} data-themed="true">
      <HackathonTabs active="discover" />
      <section className={styles.detailHero} aria-labelledby="h-title">
        <p className={styles.kicker}>
          <Icon name="code" size={22} /> Hackathon {h.status === "draft" ? "· Draft preview" : ""}
        </p>
        <h1 id="h-title" className={styles.detailTitle}>
          {h.title}
        </h1>
        <p className={styles.detailSummary}>{h.summary}</p>
        <ul className={styles.facts}>
          <li>
            <Icon name="pin" size={20} /> {h.location} · {labelFor(HACKATHON_MODES, h.mode)}
          </li>
          <li>
            <Icon name="people" size={20} /> {teamSizeLabel(h.teamSize)}
          </li>
          <li>
            <Icon name="calendar" size={20} /> Register by {formatDateTime(h.registrationClosesAt)}
          </li>
          <li>
            <Icon name="clock" size={20} /> {formatDateTime(h.startsAt)} → {formatDateTime(h.endsAt)}
          </li>
        </ul>
        {h.manages ? (
          <Link href={`/organizer/${h.id}`} className="btn btn-accent btn-sm">
            Manage as organizer
          </Link>
        ) : null}
      </section>

      <div className={styles.detailGrid}>
        <div className={styles.detailMain}>
          {h.description ? (
            <section className={styles.panel} aria-labelledby="brief">
              <h2 id="brief" className={styles.panelTitle}>
                The brief
              </h2>
              <p className={styles.pre}>{h.description}</p>
            </section>
          ) : null}
          <section className={styles.panel} aria-labelledby="rounds">
            <h2 id="rounds" className={styles.panelTitle}>
              Rounds
            </h2>
            <ol className={styles.roundList}>
              {h.rounds.map((r, i) => (
                <li key={r.id}>
                  <span className={styles.roundDot} data-status={r.status}>
                    {i + 1}
                  </span>
                  <div>
                    <p className={styles.roundName}>{r.name}</p>
                    {r.brief ? <p>{r.brief}</p> : null}
                    <p className={styles.muted}>
                      Due {formatDateTime(r.dueAt)} · {ROUND_LABELS[r.status]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className={styles.panel} aria-labelledby="criteria">
            <h2 id="criteria" className={styles.panelTitle}>
              How it's judged
            </h2>
            <ul className={styles.criteria}>
              {h.criteria.map((c) => (
                <li key={c.id}>
                  <span>{c.name}</span>
                  <strong>{c.max}</strong>
                </li>
              ))}
              <li className={styles.criteriaTotal}>
                <span>Total</span>
                <strong>{totalMax(h.criteria)}</strong>
              </li>
            </ul>
          </section>
        </div>

        <aside id="register" className={styles.panel} aria-labelledby="register-title">
          <h2 id="register-title" className={styles.panelTitle}>
            Register your team
          </h2>
          {h.registration ? (
            <div className={styles.registered}>
              <p className={styles.regBadge} data-status={h.registration.status}>
                <Icon name="check" size={18} /> {REG[h.registration.status]}
              </p>
              <p>
                Team: <strong>{h.registration.teamName}</strong>
              </p>
              <Link href="/hackathons/my" className="btn btn-primary btn-sm">
                Go to My Hackathon
              </Link>
            </div>
          ) : h.isJudge ? (
            <p className={styles.note}>You're a judge for this hackathon, so you can't register a team.</p>
          ) : open ? (
            <RegisterTeam hackathonId={h.id} teams={h.eligibleTeams} teamSize={h.teamSize} />
          ) : (
            <p className={styles.note}>Registration is closed.</p>
          )}
          {!h.registration && open ? (
            <p className={styles.muted}>
              Need a team? <Link href="/teams?type=hackathon">Find one</Link> or <Link href="/teams/new">create one</Link>.
            </p>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
