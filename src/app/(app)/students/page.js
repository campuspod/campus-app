import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { browseMembers } from "@/lib/server/profiles";
import { profileHeadline } from "@/lib/shared/profile-rules";
import { StatePanel } from "@/components/ui/StatePanel";
import { Avatar } from "@/components/app/Avatar";
import { Icon } from "@/components/admin/icons";
import { ConnectButton } from "@/components/profile/ConnectButton";
import styles from "@/components/profile/explore.module.scss";
import { PageHero } from "@/components/app/PageHero";

export const metadata = { title: "Explore" };

function href(params) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `/students?${s}` : "/students";
}

export default async function ExploreStudentsPage({ searchParams }) {
  const user = await requireUser("/students");
  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const scope = sp?.scope === "all" || !user.collegeId ? "all" : "college";
  let status = "ok";
  let rows = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      rows = await browseMembers(getDb(), user, { scope, q });
    } catch {
      status = "error";
    }
  }

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero art="explore" label="Explore" title="Discover opportunities and your people." lead="Browse hackathons, events and teams, and find the students to build them with." />

      <nav className={styles.discover} aria-label="Discover">
        <Link href="/hackathons" className={styles.discoverCard}>
          <Icon name="code" size={24} />
          <span>
            <strong>Hackathons</strong>
            <small>Open competitions to register for</small>
          </span>
        </Link>
        <Link href="/events" className={styles.discoverCard}>
          <Icon name="calendar" size={24} />
          <span>
            <strong>Events</strong>
            <small>Talks, workshops and campus events</small>
          </span>
        </Link>
        <Link href="/teams" className={styles.discoverCard}>
          <Icon name="people" size={24} />
          <span>
            <strong>Find a Team</strong>
            <small>Teams recruiting by role and skill</small>
          </span>
        </Link>
      </nav>

      <h2 className={styles.sectionTitle}>Students</h2>

      <form className={styles.controls} action="/students" role="search">
        {scope === "all" ? <input type="hidden" name="scope" value="all" /> : null}
        <span className={styles.searchBox}>
          <label htmlFor="sq" className="visually-hidden">
            Name or skill
          </label>
          <Icon name="search" size={20} />
          <input id="sq" name="q" type="search" className="input" defaultValue={q} placeholder="Search by name or skill, e.g. React" maxLength={60} />
        </span>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        {user.collegeId ? (
          <div className={styles.segmented} role="group" aria-label="Who to show">
            <Link href={href({ q })} aria-current={scope === "college" ? "page" : undefined}>
              My college
            </Link>
            <Link href={href({ q, scope: "all" })} aria-current={scope === "all" ? "page" : undefined}>
              All colleges
            </Link>
          </div>
        ) : null}
      </form>

      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !rows.length ? (
        q ? (
          <StatePanel variant="no-match" body={`No students match “${q}”${scope === "college" ? " at your college. Try All colleges." : "."}`} action={scope === "college" && user.collegeId ? { href: href({ q, scope: "all" }), label: "Search all colleges" } : undefined} />
        ) : (
          <StatePanel variant="empty" title="No students to show yet" body="Students appear here once they set up their profiles." />
        )
      ) : null}

      {rows.length ? (
        <ul className={styles.grid}>
          {rows.map((r) => (
            <li key={r.id} className={styles.card}>
              <Link href={`/profile/${r.id}`} className={styles.cardLink} aria-label={`${r.name}'s profile`}>
                <Avatar name={r.name} image={r.image} size={72} />
              </Link>
              <div className={styles.body}>
                <Link href={`/profile/${r.id}`} className={styles.name}>
                  {r.name}
                </Link>
                {profileHeadline(r) ? <p className={styles.meta}>{profileHeadline(r)}</p> : null}
                {r.college ? (
                  <p className={styles.meta}>
                    <Icon name="shield" size={14} /> {r.college}
                  </p>
                ) : null}
                {r.skills.length ? (
                  <ul className={styles.skills} aria-label="Skills">
                    {r.skills.map((s) => (
                      <li key={s}>
                        <Link href={href({ q: s, scope: scope === "all" ? "all" : "" })}>{s}</Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className={styles.action}>
                <ConnectButton userId={r.id} initialState={r.state} name={r.name} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </main>
  );
}
