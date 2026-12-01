import Link from "next/link";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { TEAM_TYPES, WORK_MODES, labelFor } from "@/lib/shared/team-options";
import { TeamArt } from "./TeamArt";
import styles from "./teams.module.scss";

/** S09 listing row. `aside` replaces the default "Request to join" action. */
export function TeamCard({ team, aside }) {
  const role = team.roles.find((r) => r.openings > 0) || team.roles[0];
  return (
    <article className={styles.card}>
      <div className={styles.cardArt}>
        <TeamArt type={team.type} />
      </div>
      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>
          <Link href={`/teams/${team.id}`}>{team.name}</Link>
          <span className={styles.typeTag}>{labelFor(TEAM_TYPES, team.type)}</span>
        </h3>
        <p className={styles.cardSummary}>{team.summary}</p>
        {role ? (
          <div className={styles.roleLine}>
            <span className={styles.openTag}>{role.openings > 0 ? "Open role" : "Role filled"}</span>
            <strong>{role.title}</strong>
            {role.skills.slice(0, 3).map((s) => (
              <span key={s} className={styles.skillTag}>
                {s}
              </span>
            ))}
            {team.roles.length > 1 ? <span className={styles.more}>+{team.roles.length - 1} more</span> : null}
          </div>
        ) : null}
        <p className={styles.cardMeta}>
          <span>
            <Icon name="clock" size={18} /> {team.commitment}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <Icon name="pin" size={18} /> {labelFor(WORK_MODES, team.workMode)}
          </span>
        </p>
      </div>
      <div className={styles.cardSide}>
        <div className={styles.faces} role="img" aria-label={`${team.memberCount} ${team.memberCount === 1 ? "member" : "members"}`}>
          {team.members.map((m) => (
            <Avatar key={m.id} name={m.name} image={m.image} size={46} />
          ))}
          {team.memberCount > 3 ? <span className={styles.moreFaces}>+{team.memberCount - 3}</span> : null}
        </div>
        {aside ?? (
          <Link href={`/teams/${team.id}#open-roles`} className={`btn btn-primary ${styles.cardCta}`}>
            {team.isMember ? "View team" : "Request to join"}
          </Link>
        )}
      </div>
    </article>
  );
}
