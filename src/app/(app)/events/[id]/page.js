import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getEventView } from "@/lib/server/events";
import { EVENT_CATEGORIES } from "@/lib/shared/event-options";
import { HACKATHON_MODES } from "@/lib/shared/hackathon-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { EventArt } from "@/components/events/EventArt";
import { RsvpButton } from "@/components/events/EventActions";
import h from "@/components/hackathons/hackathons.module.scss";
import styles from "@/components/events/events.module.scss";

export const metadata = { title: "Event" };

export default async function EventDetailPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/events/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={h.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let e;
  try {
    e = await getEventView(getDb(), user, id);
  } catch {
    return (
      <main id="main" className={h.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!e) notFound();
  const now = new Date();
  let reason = "";
  if (e.status === "cancelled") reason = "This event was cancelled.";
  else if (e.status === "draft") reason = "This event isn't published yet.";
  else if (new Date(e.registrationClosesAt) <= now) reason = "Registration has closed.";
  else if (e.seatsLeft === 0) reason = "This event is full.";

  return (
    <main id="main" className={h.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/events">Events</Link> <span aria-hidden="true">/</span> <span aria-current="page">{e.title}</span>
      </nav>
      <div className={styles.detail}>
        <div className={styles.detailMain}>
          <div className={styles.detailArt}>
            <EventArt category={e.category} size={96} />
          </div>
          <p className={h.kicker}>{labelFor(EVENT_CATEGORIES, e.category)}</p>
          <h1 className={h.myTitle}>{e.title}</h1>
          {e.status === "cancelled" ? (
            <p className={styles.cancelBanner} role="status">
              <strong>Cancelled.</strong> {e.cancelReason}
            </p>
          ) : null}
          <p className={styles.summary}>{e.summary}</p>
          {e.description ? <p className={h.pre}>{e.description}</p> : null}
        </div>
        <aside id="rsvp" className={h.panel} aria-labelledby="rsvp-title">
          <h2 id="rsvp-title" className={h.panelTitle}>
            {e.registered ? "You're registered" : "Register"}
          </h2>
          <ul className={styles.facts}>
            <li>
              <Icon name="calendar" size={20} /> {formatDateTime(e.startsAt)} → {formatDateTime(e.endsAt)}
            </li>
            <li>
              <Icon name="pin" size={20} /> {e.location} · {labelFor(HACKATHON_MODES, e.mode)}
            </li>
            <li>
              <Icon name="clock" size={20} /> Registration closes {formatDateTime(e.registrationClosesAt)}
            </li>
            <li>
              <Icon name="people" size={20} /> {e.seatsLeft == null ? "Open to all" : `${e.seatsLeft} ${e.seatsLeft === 1 ? "seat" : "seats"} left`}
            </li>
          </ul>
          {e.joinLink ? (
            <a className={styles.joinLink} href={e.joinLink} target="_blank" rel="noopener noreferrer">
              <Icon name="link" size={18} /> Joining link<span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ) : e.hasJoinLink ? (
            <p className={h.muted}>The joining link appears here after you register.</p>
          ) : null}
          <RsvpButton eventId={e.id} registered={e.registered} canRegister={!reason} reason={reason} />
          {e.manages ? (
            <Link href={`/organizer/events/${e.id}`} className="btn btn-ghost btn-sm">
              Manage as organizer
            </Link>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
