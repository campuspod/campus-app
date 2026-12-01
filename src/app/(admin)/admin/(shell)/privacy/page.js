import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { pendingDeletionRequests } from "@/lib/server/privacy";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/app/(admin)/admin/(shell)/admin.module.scss";

export const metadata = { title: "Privacy requests" };

// F29: pending account-deletion requests. Completing one is a reviewed manual process (see docs/features/F29-privacy).
export default async function PrivacyRequestsPage() {
  await requireAdmin("/admin/privacy");
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let list;
  try {
    list = await pendingDeletionRequests(getDb());
  } catch {
    return <StatePanel variant="error" />;
  }
  return (
    <>
      <h1 className={styles.pageTitle}>Privacy requests</h1>
      <p className={styles.lead}>Pending account-deletion requests, oldest first. Follow the documented deletion steps, then confirm to the student by email.</p>
      {list.length ? (
        <ul className={styles.card}>
          {list.map((r) => (
            <li key={r.userId}>
              {r.name ? `${r.name} · ` : ""}
              {r.email} · requested {formatDateTime(r.requestedAt)}
            </li>
          ))}
        </ul>
      ) : (
        <StatePanel variant="empty" title="No pending requests" body="Account-deletion requests from students appear here." />
      )}
    </>
  );
}
