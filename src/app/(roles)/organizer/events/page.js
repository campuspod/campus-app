import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { organizerEvents } from "@/lib/server/events";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "My events" };
const STATUS = { draft: "Draft", published: "Published", cancelled: "Cancelled" };

export default async function OrganizerEventsPage() {
  const user = await requireUser("/organizer/events");
  let status = "ok";
  let list = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      list = await organizerEvents(getDb(), user);
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>My events</h1>
        <Link href="/organizer/events/new" className="btn btn-primary">
          <Icon name="plus" size={20} /> Create event
        </Link>
      </div>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !list.length ? (
        <StatePanel variant="empty" title="No events yet" body="Create a talk, workshop or campus event, then publish it so students can register." action={{ href: "/organizer/events/new", label: "Create event" }} />
      ) : null}
      {list.length ? (
        <ul className={styles.eventList}>
          {list.map((e) => (
            <li key={e.id}>
              <Link href={`/organizer/events/${e.id}`} className={styles.eventRow}>
                <span className={styles.tile}>
                  <Icon name="calendar" size={24} />
                </span>
                <span>
                  <span className={styles.eventName}>{e.title}</span>
                  <span className={styles.muted}>
                    {" "}
                    · {formatDateTime(e.startsAt)} · {e.registeredCount}
                    {e.capacity ? `/${e.capacity}` : ""} registered
                  </span>
                </span>
                <span className={styles.statusPill} data-status={e.status}>
                  {STATUS[e.status]}
                </span>
                <Icon name="arrow" size={20} />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
