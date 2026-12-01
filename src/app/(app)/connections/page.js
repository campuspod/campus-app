import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { listConnections } from "@/lib/server/connections";
import { profileHeadline } from "@/lib/shared/profile-rules";
import { StatePanel } from "@/components/ui/StatePanel";
import { Avatar } from "@/components/app/Avatar";
import { ConnectButton } from "@/components/profile/ConnectButton";
import styles from "@/components/profile/profile.module.scss";

export const metadata = { title: "Connections" };

function People({ title, rows, state, empty }) {
  return (
    <section className={styles.panel} aria-label={title}>
      <h2 className={styles.panelTitle}>
        {title} <span className={styles.count}>{rows.length}</span>
      </h2>
      {rows.length ? (
        <ul className={styles.people}>
          {rows.map((r) => (
            <li key={r.id} className={styles.person}>
              <Avatar name={r.name} image={r.image} size={48} />
              <div className={styles.personText}>
                <Link href={`/profile/${r.id}`} className={styles.personName}>
                  {r.name}
                </Link>
                {profileHeadline(r) ? <p className={styles.personMeta}>{profileHeadline(r)}</p> : null}
              </div>
              <ConnectButton userId={r.id} initialState={state} name={r.name} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.emptyText}>{empty}</p>
      )}
    </section>
  );
}

export default async function ConnectionsPage() {
  const user = await requireUser("/connections");
  let data = null;
  let status = "ok";
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      data = await listConnections(getDb(), user.id);
    } catch {
      status = "error";
    }
  }
  return (
    <main id="main" className={styles.listPage} data-themed="true">
      <h1 className={styles.pageTitle}>Connections</h1>
      {status !== "ok" ? (
        <StatePanel variant={status} />
      ) : (
        <>
          <People title="Requests for you" rows={data.incoming} state="incoming" empty="No pending requests." />
          <People title="Your connections" rows={data.connected} state="connected" empty="You haven't connected with anyone yet. Explore students to find people by name or skill." />
          <People title="Sent requests" rows={data.outgoing} state="outgoing" empty="No requests waiting for a reply." />
        </>
      )}
    </main>
  );
}
