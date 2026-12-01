import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { organizerHackathons } from "@/lib/server/hackathons";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "My hackathons" };

const STATUS = { draft: "Draft", published: "Published", archived: "Archived" };

export default async function OrganizerHome() {
  const user = await requireUser("/organizer");
  let status = "ok";
  let list = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      list = await organizerHackathons(getDb(), user);
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>Organizer dashboard</h1>
        <Link href="/organizer/new" className="btn btn-primary">
          <Icon name="plus" size={20} /> Create hackathon
        </Link>
      </div>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !list.length ? (
        <StatePanel variant="empty" title="No hackathons yet" body="Create a hackathon with its rounds and scoring criteria, then publish it so teams can register." action={{ href: "/organizer/new", label: "Create hackathon" }} />
      ) : null}
      {list.length ? (
        <ul className={styles.eventList}>
          {list.map((h) => (
            <li key={h.id}>
              <Link href={`/organizer/${h.id}`} className={styles.eventRow}>
                <span className={styles.tile}>
                  <Icon name="code" size={24} />
                </span>
                <span className={styles.eventName}>{h.title}</span>
                <span className={styles.statusPill} data-status={h.status}>
                  {STATUS[h.status]}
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
