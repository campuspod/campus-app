import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { discoverEvents, myEvents } from "@/lib/server/events";
import { EVENT_CATEGORIES, EVENT_WINDOWS } from "@/lib/shared/event-options";
import { HACKATHON_MODES } from "@/lib/shared/hackathon-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { EventArt } from "@/components/events/EventArt";
import heroPhoto from "../../../../public/images/hero-students-campus.jpg";
import h from "@/components/hackathons/hackathons.module.scss";
import styles from "@/components/events/events.module.scss";
import { PageHero } from "@/components/app/PageHero";

export const metadata = { title: "Events" };

const pick = (v, list) => (list.some((o) => o.value === v) ? v : "");

function EventCard({ e }) {
  return (
    <li className={styles.card}>
      <EventArt category={e.category} />
      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>{e.title}</h3>
        <p className={styles.cardMeta}>
          <Icon name={e.mode === "online" ? "laptop" : "pin"} size={18} /> {labelFor(EVENT_CATEGORIES, e.category)} · {e.mode === "online" ? "Online" : e.location}
        </p>
        <p className={styles.cardMeta}>
          <Icon name="calendar" size={18} /> {formatDateTime(e.startsAt)}
        </p>
        {e.status === "cancelled" ? <span className={styles.cancelled}>Cancelled</span> : null}
        <Link href={`/events/${e.id}`} className={`btn btn-accent btn-block ${styles.cardCta}`}>
          View details
        </Link>
      </div>
    </li>
  );
}

export default async function EventsPage({ searchParams }) {
  const user = await requireUser("/events");
  const sp = await searchParams;
  const tab = sp?.tab === "my" ? "my" : "discover";
  const filters = {
    q: typeof sp?.q === "string" ? sp.q.slice(0, 60) : "",
    category: pick(sp?.category, EVENT_CATEGORIES),
    mode: pick(sp?.mode, HACKATHON_MODES),
    when: pick(sp?.when, EVENT_WINDOWS),
  };
  const filtered = Boolean(filters.q || filters.category || filters.mode || filters.when);
  let status = "ok";
  let list = [];
  let mine = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      if (tab === "discover") list = await discoverEvents(getDb(), filters);
      else mine = await myEvents(getDb(), user.id);
    } catch {
      status = "error";
    }
  }
  const featured = tab === "discover" && !filtered ? list[0] : null;
  const rest = featured ? list.slice(1) : list;

  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero art="events" label="Events" title="Talks, workshops and campus moments." lead="Register for upcoming events and keep every seat you have booked in one place." />
      <nav className={h.tabs} aria-label="Events">
        <Link href="/events" aria-current={tab === "discover" ? "page" : undefined}>
          Discover
        </Link>
        <Link href="/events?tab=my" aria-current={tab === "my" ? "page" : undefined}>
          My events
        </Link>
      </nav>

      {tab === "discover" ? (
        <form className={styles.filters} action="/events" role="search">
          <span className={h.searchBox}>
            <label htmlFor="eq" className="visually-hidden">
              Search events
            </label>
            <Icon name="search" size={20} />
            <input id="eq" name="q" type="search" className="input" defaultValue={filters.q} placeholder="Search events" maxLength={60} />
          </span>
          {[
            ["category", "Category", EVENT_CATEGORIES],
            ["mode", "Mode", HACKATHON_MODES],
            ["when", "Date", EVENT_WINDOWS],
          ].map(([name, label, options]) => (
            <span key={name}>
              <label htmlFor={`e-${name}`} className="visually-hidden">
                {label}
              </label>
              <select id={`e-${name}`} name={name} className="input" defaultValue={filters[name]}>
                <option value="">{label}</option>
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </span>
          ))}
          <button type="submit" className="btn btn-outline">
            Apply
          </button>
        </form>
      ) : null}

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {featured ? (
        <section className={h.featured} aria-labelledby="featured-event">
          <div className={h.featuredCopy}>
            <h2 id="featured-event" className={h.featuredTitle}>
              {featured.title}
            </h2>
            <p>{labelFor(EVENT_CATEGORIES, featured.category)}</p>
            <p>
              <Icon name="pin" size={20} /> {featured.location} · {labelFor(HACKATHON_MODES, featured.mode)}
            </p>
            <p>
              <Icon name="calendar" size={20} /> {formatDateTime(featured.startsAt)}
            </p>
            <div className={h.featuredActions}>
              <Link href={`/events/${featured.id}`} className="btn btn-accent">
                View event
              </Link>
              <Link href={`/events/${featured.id}#rsvp`} className={`btn ${h.ghostLight}`}>
                Register
              </Link>
            </div>
          </div>
          <Image src={heroPhoto} alt="" className={h.featuredPhoto} sizes="(max-width: 900px) 100vw, 600px" placeholder="blur" />
        </section>
      ) : null}

      {status === "ok" && tab === "discover" ? (
        <section aria-labelledby="explore-events">
          <h2 id="explore-events" className={h.sectionTitle}>
            Explore events
          </h2>
          {rest.length ? (
            <ul className={styles.grid}>
              {rest.map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </ul>
          ) : filtered ? (
            <StatePanel variant="no-match" body="No upcoming events match these filters." action={{ href: "/events", label: "Clear filters" }} />
          ) : featured ? (
            <p className={h.muted}>No other upcoming events right now.</p>
          ) : (
            <StatePanel variant="empty" title="No upcoming events yet" body="Events appear here when organizers publish them." />
          )}
        </section>
      ) : null}

      {status === "ok" && tab === "my" ? (
        <>
          <section aria-labelledby="upcoming-title">
            <h2 id="upcoming-title" className={h.sectionTitle}>
              Upcoming
            </h2>
            {mine.upcoming.length ? (
              <ul className={styles.grid}>
                {mine.upcoming.map((e) => (
                  <EventCard key={e.id} e={e} />
                ))}
              </ul>
            ) : (
              <StatePanel variant="empty" title="No upcoming registrations" body="Events you register for appear here." action={{ href: "/events", label: "Discover events" }} />
            )}
          </section>
          {mine.past.length ? (
            <section aria-labelledby="past-title">
              <h2 id="past-title" className={h.sectionTitle}>
                Past
              </h2>
              <ul className={styles.grid}>
                {mine.past.map((e) => (
                  <EventCard key={e.id} e={e} />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
