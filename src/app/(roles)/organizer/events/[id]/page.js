import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { EventError, getEventForOrganizer } from "@/lib/server/events";
import { EVENT_CATEGORIES } from "@/lib/shared/event-options";
import { HACKATHON_MODES } from "@/lib/shared/hackathon-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { EventStatusActions } from "@/components/events/EventActions";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "Manage event" };
const STATUS = { draft: "Draft", published: "Published", cancelled: "Cancelled" };

export default async function ManageEventPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/organizer/events/${id}`);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let e;
  try {
    e = await getEventForOrganizer(getDb(), user, id);
  } catch (err) {
    if (err instanceof EventError) notFound();
    return <StatePanel variant="error" />;
  }
  const v = e.values;
  const seats = v.capacity === "" ? "No limit" : `${Math.max(0, v.capacity - e.registeredCount)} of ${v.capacity} seats left`;
  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>{v.title}</h1>
        <span className={styles.statusPill} data-status={e.status}>
          {STATUS[e.status]}
        </span>
      </div>
      <section className={styles.statusBar} aria-label="Event status">
        <p className={styles.muted}>
          {labelFor(EVENT_CATEGORIES, v.category)} · {labelFor(HACKATHON_MODES, v.mode)} · {v.location}
          <br />
          {formatDateTime(v.startsAt)} → {formatDateTime(v.endsAt)} · registration closes {formatDateTime(v.registrationClosesAt)}
        </p>
        <div className={styles.inline}>
          {e.status !== "cancelled" ? (
            <Link href={`/organizer/events/${e.id}/edit`} className="btn btn-outline btn-sm">
              Edit details
            </Link>
          ) : null}
          {e.status !== "draft" ? (
            <Link href={`/events/${e.id}`} className="btn btn-ghost btn-sm">
              View student page
            </Link>
          ) : null}
          <EventStatusActions eventId={e.id} status={e.status} />
        </div>
      </section>
      {e.status === "cancelled" && e.cancelReason ? <p className={styles.waiting}>Cancelled: {e.cancelReason}</p> : null}
      <section className={styles.card} aria-labelledby="attendees">
        <h2 id="attendees" className={styles.cardTitle}>
          Attendees · {e.registeredCount}
        </h2>
        <p className={styles.muted}>{seats}</p>
        {e.attendees.length ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Registered</th>
              </tr>
            </thead>
            <tbody>
              {e.attendees.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/profile/${a.id}`}>{a.name}</Link>
                  </td>
                  <td>{formatDateTime(a.registeredAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.muted}>{e.status === "draft" ? "Publish the event to open registration." : "No one has registered yet."}</p>
        )}
      </section>
    </>
  );
}
