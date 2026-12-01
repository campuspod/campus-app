import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getTeamView } from "@/lib/server/teams";
import { isProfileComplete } from "@/lib/server/profiles";
import { TEAM_TYPES, WORK_MODES, labelFor } from "@/lib/shared/team-options";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { TeamArt } from "@/components/teams/TeamArt";
import { JoinRequest, PendingRequests, RemoveMember, TeamControls } from "@/components/teams/TeamActions";
import styles from "@/components/teams/teams.module.scss";

export const metadata = { title: "Team" };

export default async function TeamPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/teams/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let team;
  let profileDone = false;
  try {
    const db = getDb();
    [team, profileDone] = await Promise.all([getTeamView(db, user.id, id), isProfileComplete(db, user.id)]);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!team) notFound();

  const canRequest = !team.isMember && team.status === "recruiting" && profileDone;
  let blockedReason = null;
  if (team.isMember) blockedReason = null;
  else if (team.status === "closed") blockedReason = "This team is closed.";
  else if (team.status !== "recruiting") blockedReason = "This team isn't taking requests right now.";
  else if (!profileDone) blockedReason = "Set up your profile to request to join.";

  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/teams">Find a team</Link> <span aria-hidden="true">/</span> <span aria-current="page">{team.name}</span>
      </nav>

      <section className={styles.hero} aria-labelledby="team-name">
        <div className={styles.heroCopy}>
          <span className={styles.typeTag}>{labelFor(TEAM_TYPES, team.type)}</span>
          <h1 id="team-name" className={styles.heroTitle}>
            {team.name}
          </h1>
          <p className={styles.heroSummary}>{team.summary}</p>
          <p className={styles.heroMeta}>
            <span>
              <Icon name="pin" size={20} /> {labelFor(WORK_MODES, team.workMode)}
            </span>
            <span aria-hidden="true">•</span>
            <span>
              <Icon name="clock" size={20} /> {team.commitment}
            </span>
            {team.status !== "recruiting" ? <span className={styles.closedTag}>{team.status === "closed" ? "Closed" : "Not recruiting"}</span> : null}
          </p>
          {team.isMember ? (
            <p className={styles.chatLink}>
              <Link href={`/messages?kind=team&id=${team.id}`} className="btn btn-primary btn-sm">
                <Icon name="chat" size={18} /> Open team chat
              </Link>
            </p>
          ) : null}
          <TeamControls teamId={team.id} isLead={team.isLead} isMember={team.isMember} status={team.status} />
        </div>
        <div className={styles.heroArt}>
          <TeamArt type={team.type} />
        </div>
      </section>

      <div className={styles.teamGrid}>
        <div className={styles.teamMain}>
          <section className={styles.panel} aria-labelledby="about-project">
            <h2 id="about-project" className={styles.panelTitle}>
              About the project
            </h2>
            {team.about ? <p className={styles.about}>{team.about}</p> : <p className={styles.muted}>{team.isLead ? "Add an About section from Edit team." : "The team hasn't added more details yet."}</p>}
          </section>

          <section id="open-roles" className={styles.rolesPanel} aria-labelledby="roles-title">
            <h2 id="roles-title" className={styles.rolesHead}>
              {team.roles.length === 1 ? "Open role" : "Open roles"}
            </h2>
            {team.roles.map((r) => (
              <div key={r.id} className={styles.roleCard}>
                <div className={styles.roleTop}>
                  <h3 className={styles.roleTitle}>{r.title}</h3>
                  <span className={styles.openings} data-full={r.openings < 1 || undefined}>
                    {r.openings < 1 ? "Filled" : `${r.openings} ${r.openings === 1 ? "opening" : "openings"}`}
                  </span>
                </div>
                <ul className={styles.skillRow} aria-label="Skills">
                  {r.skills.map((s) => (
                    <li key={s} className={styles.skillTag}>
                      {s}
                    </li>
                  ))}
                </ul>
                {r.contribution ? (
                  <p className={styles.contribution}>
                    <strong>Contribution:</strong> {r.contribution}
                  </p>
                ) : null}
                <JoinRequest teamId={team.id} role={r} myRequest={team.myRequest} canRequest={canRequest} blockedReason={blockedReason} />
              </div>
            ))}
          </section>
        </div>

        <div className={styles.teamSide}>
          {team.isLead ? (
            <section className={styles.panel} aria-labelledby="requests-title">
              <h2 id="requests-title" className={styles.panelTitle}>
                Join requests {team.pending.length ? <span className={styles.count}>{team.pending.length}</span> : null}
              </h2>
              <PendingRequests teamId={team.id} pending={team.pending} />
            </section>
          ) : null}
          <section className={styles.panel} aria-labelledby="members-title">
            <h2 id="members-title" className={styles.panelTitle}>
              Team members
            </h2>
            <ul className={styles.memberList}>
              {team.members.map((m) => (
                <li key={m.id} className={styles.member}>
                  <Avatar name={m.name} image={m.image} size={72} />
                  <div className={styles.memberText}>
                    <p className={styles.memberName}>{m.name}</p>
                    <span className={styles.roleTag}>{m.lead ? "Team lead" : m.roleTitle}</span>
                  </div>
                  <div className={styles.memberActions}>
                    <Link href={`/profile/${m.id}`} className={styles.viewProfile}>
                      View profile
                    </Link>
                    {team.isLead && !m.lead ? <RemoveMember teamId={team.id} member={m} /> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
