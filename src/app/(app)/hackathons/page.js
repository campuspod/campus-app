import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { discoverHackathons } from "@/lib/server/hackathons";
import { HACKATHON_MODES, teamSizeLabel } from "@/lib/shared/hackathon-options";
import { labelFor } from "@/lib/shared/team-options";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { TeamArt } from "@/components/teams/TeamArt";
import { HackathonTabs } from "@/components/hackathons/HackathonTabs";
import heroPhoto from "../../../../public/images/hero-students-campus.jpg";
import styles from "@/components/hackathons/hackathons.module.scss";
import { PageHero } from "@/components/app/PageHero";
import hero from "@/components/app/page-hero.module.scss";

export const metadata = { title: "Hackathons" };

const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export default async function HackathonsPage({ searchParams }) {
  await requireUser("/hackathons");
  const sp = await searchParams;
  const filters = {
    q: typeof sp?.q === "string" ? sp.q.slice(0, 60) : "",
    mode: HACKATHON_MODES.some((m) => m.value === sp?.mode) ? sp.mode : "",
    size: ["solo", "team"].includes(sp?.size) ? sp.size : "",
  };
  const filtered = Boolean(filters.q || filters.mode || filters.size);
  let status = "ok";
  let list = [];
  let featured = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      list = await discoverHackathons(db, filters);
      featured = filtered ? null : list[0] || null;
    } catch {
      status = "error";
    }
  }
  const rest = featured ? list.slice(1) : list;

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero art="hackathons" label="Hackathons" title="Build something worth shipping." lead="Find open hackathons, register your team and follow every round from submission to results.">
        <Link href="/teams?tab=mine" className={hero.ctaGhost}>
          <Icon name="people" size={16} /> My teams
        </Link>
      </PageHero>
      <HackathonTabs active="discover" />

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {featured ? (
        <section className={styles.featured} aria-labelledby="featured-title">
          <div className={styles.featuredCopy}>
            <Icon name="code" size={32} />
            <h2 id="featured-title" className={styles.featuredTitle}>
              {featured.title}
            </h2>
            <p>
              <Icon name="pin" size={20} /> {featured.location} · {labelFor(HACKATHON_MODES, featured.mode)}
            </p>
            <p>
              <Icon name="people" size={20} /> {teamSizeLabel(featured.teamSize)} · <strong>Register by {shortDate.format(new Date(featured.registrationClosesAt))}</strong>
            </p>
            <div className={styles.featuredActions}>
              <Link href={`/hackathons/${featured.id}#register`} className="btn btn-accent">
                Register team
              </Link>
              <Link href={`/hackathons/${featured.id}`} className={`btn ${styles.ghostLight}`}>
                View details
              </Link>
            </div>
          </div>
          <Image src={heroPhoto} alt="" className={styles.featuredPhoto} sizes="(max-width: 900px) 100vw, 600px" placeholder="blur" />
        </section>
      ) : null}

      {status === "ok" ? (
        <section aria-labelledby="explore-title">
          <h2 id="explore-title" className={styles.sectionTitle}>
            Explore hackathons
          </h2>
          <form className={styles.filters} action="/hackathons" role="search">
            <span className={styles.searchBox}>
              <label htmlFor="hq" className="visually-hidden">
                Search hackathons
              </label>
              <Icon name="search" size={20} />
              <input id="hq" name="q" type="search" className="input" defaultValue={filters.q} placeholder="Search hackathons" maxLength={60} />
            </span>
            <label htmlFor="hmode" className="visually-hidden">
              Mode
            </label>
            <select id="hmode" name="mode" className="input" defaultValue={filters.mode}>
              <option value="">Mode</option>
              {HACKATHON_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <label htmlFor="hsize" className="visually-hidden">
              Team size
            </label>
            <select id="hsize" name="size" className="input" defaultValue={filters.size}>
              <option value="">Team size</option>
              <option value="solo">Solo allowed</option>
              <option value="team">Teams of 2+</option>
            </select>
            <button type="submit" className="btn btn-outline">
              Apply
            </button>
          </form>
          {rest.length ? (
            <ul className={styles.grid}>
              {rest.map((h) => (
                <li key={h.id} className={styles.card}>
                  <div className={styles.cardArt}>
                    <TeamArt type={h.mode === "online" ? "side_project" : "hackathon"} />
                  </div>
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>{h.title}</h3>
                    <p>
                      <Icon name="laptop" size={18} /> {labelFor(HACKATHON_MODES, h.mode)}
                    </p>
                    <p>
                      <Icon name="people" size={18} /> {teamSizeLabel(h.teamSize)}
                    </p>
                    <p>
                      <Icon name="calendar" size={18} /> Register by <strong>{shortDate.format(new Date(h.registrationClosesAt))}</strong>
                    </p>
                    <Link href={`/hackathons/${h.id}`} className="btn btn-outline btn-sm">
                      View details
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : filtered ? (
            <StatePanel variant="no-match" body="No open hackathons match these filters." action={{ href: "/hackathons", label: "Clear filters" }} />
          ) : !featured ? (
            <StatePanel variant="empty" title="No open hackathons yet" body="Hackathons appear here when an organizer publishes one with registration open." />
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
