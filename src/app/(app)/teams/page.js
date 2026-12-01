import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { discoverTeams, myRequests, myTeams } from "@/lib/server/teams";
import { TEAM_TYPES, WORK_MODES, labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { TeamCard } from "@/components/teams/TeamCard";
import { WithdrawButton } from "@/components/teams/TeamActions";
import styles from "@/components/teams/teams.module.scss";
import { PageHero } from "@/components/app/PageHero";
import hero from "@/components/app/page-hero.module.scss";

export const metadata = { title: "Find a team" };

const TABS = [
  { key: "discover", label: "Discover" },
  { key: "mine", label: "My teams" },
  { key: "requests", label: "My requests" },
];
const REQUEST_STATUS = { pending: "Waiting", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn" };

function pick(value, allowed) {
  return typeof value === "string" && allowed.includes(value) ? value : "";
}

export default async function TeamsPage({ searchParams }) {
  const user = await requireUser("/teams");
  const sp = await searchParams;
  const tab = pick(sp?.tab, TABS.map((t) => t.key)) || "discover";
  const filters = {
    q: typeof sp?.q === "string" ? sp.q.slice(0, 60) : "",
    type: pick(sp?.type, TEAM_TYPES.map((t) => t.value)),
    workMode: pick(sp?.mode, WORK_MODES.map((t) => t.value)),
    skill: typeof sp?.skill === "string" ? sp.skill.trim().slice(0, 30) : "",
  };
  const filtered = Boolean(filters.q || filters.type || filters.workMode || filters.skill);

  let status = "ok";
  let data = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      if (tab === "discover") data = await discoverTeams(db, user.id, filters);
      else if (tab === "mine") data = await myTeams(db, user.id);
      else data = await myRequests(db, user.id);
    } catch {
      status = "error";
    }
  }

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero art="teams" label="Find a team" title="Find the people to build it with." lead="Find an open role for a startup, side project, or hackathon — or start a team of your own.">
        <Link href="/teams/new" className={hero.cta}>
          <Icon name="plus" size={16} /> Create team
        </Link>
      </PageHero>

      <nav className={styles.tabs} aria-label="Teams">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === "discover" ? "/teams" : `/teams?tab=${t.key}`} className={styles.tab} aria-current={t.key === tab ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "discover" ? (
        <form className={styles.filters} action="/teams" role="search">
          <div className={styles.filterSearch}>
            <label htmlFor="team-q" className="visually-hidden">
              Search teams, roles or skills
            </label>
            <Icon name="search" size={20} className={styles.filterIcon} />
            <input id="team-q" name="q" type="search" className="input" defaultValue={filters.q} placeholder="Search teams, roles or skills" maxLength={60} />
          </div>
          <label className="visually-hidden" htmlFor="team-type">Team type</label>
          <select id="team-type" name="type" className="input" defaultValue={filters.type}>
            <option value="">Team type</option>
            {TEAM_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <label className="visually-hidden" htmlFor="team-skill">Skill</label>
          <input id="team-skill" name="skill" className="input" defaultValue={filters.skill} placeholder="Skill" maxLength={30} />
          <label className="visually-hidden" htmlFor="team-mode">Work mode</label>
          <select id="team-mode" name="mode" className="input" defaultValue={filters.workMode}>
            <option value="">Work mode</option>
            {WORK_MODES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <button type="submit" className="btn btn-outline">Apply</button>
          {filtered ? (
            <Link href="/teams" className={styles.clear}>
              Clear filters
            </Link>
          ) : null}
        </form>
      ) : null}

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {status === "ok" && tab === "discover" ? (
        <section aria-labelledby="recruiting">
          <h2 id="recruiting" className={styles.sectionTitle}>
            Teams recruiting
          </h2>
          {data.length ? (
            <div className={styles.cardList}>
              {data.map((t) => (
                <TeamCard key={t.id} team={t} />
              ))}
            </div>
          ) : filtered ? (
            <StatePanel variant="no-match" body="No recruiting teams match these filters." action={{ href: "/teams", label: "Clear filters" }} />
          ) : (
            <StatePanel variant="empty" title="No teams are recruiting yet" body="Be the first: create a team and list the roles you need." action={{ href: "/teams/new", label: "Create team" }} />
          )}
        </section>
      ) : null}

      {status === "ok" && tab === "mine" ? (
        data.length ? (
          <div className={styles.cardList}>
            {data.map((t) => (
              <TeamCard
                key={t.id}
                team={t}
                aside={
                  <div className={styles.mineAside}>
                    {t.isLead ? <span className={styles.leadTag}>Team lead</span> : null}
                    {t.isLead && t.pendingRequests ? (
                      <span className={styles.pendingTag}>
                        {t.pendingRequests} pending {t.pendingRequests === 1 ? "request" : "requests"}
                      </span>
                    ) : null}
                    {t.status === "closed" ? <span className={styles.closedTag}>Closed</span> : null}
                    <Link href={`/teams/${t.id}`} className="btn btn-primary btn-sm">
                      {t.isLead ? "Manage team" : "View team"}
                    </Link>
                  </div>
                }
              />
            ))}
          </div>
        ) : (
          <StatePanel variant="empty" title="You're not on a team yet" body="Request to join a team in Discover, or create your own." action={{ href: "/teams/new", label: "Create team" }} />
        )
      ) : null}

      {status === "ok" && tab === "requests" ? (
        data.length ? (
          <ul className={styles.myRequests}>
            {data.map((r) => (
              <li key={r.id} className={styles.myRequest}>
                <div>
                  <Link href={`/teams/${r.teamId}`} className={styles.personLink}>
                    {r.teamName}
                  </Link>
                  <p className={styles.muted}>
                    {r.roleTitle}
                    {r.teamType ? ` · ${labelFor(TEAM_TYPES, r.teamType)}` : ""} · Sent {formatDateTime(r.createdAt)}
                  </p>
                </div>
                <span className={styles.statusTag} data-status={r.status}>
                  {REQUEST_STATUS[r.status]}
                </span>
                {r.status === "pending" ? <WithdrawButton teamId={r.teamId} /> : null}
              </li>
            ))}
          </ul>
        ) : (
          <StatePanel variant="empty" title="No requests yet" body="Requests you send to teams appear here with their status." action={{ href: "/teams", label: "Discover teams" }} />
        )
      ) : null}
    </main>
  );
}
