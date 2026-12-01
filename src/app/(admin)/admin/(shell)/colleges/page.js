import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { REQUEST_STATUSES, countCollegeRequests, listCollegeRequests } from "@/lib/server/colleges";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { CollegeDecision } from "@/components/admin/CollegeDecision";
import { RegionSelect } from "@/components/admin/RegionSelect";
import { formatDateTime } from "@/lib/shared/format";
import styles from "../admin.module.scss";

export const metadata = { title: "College approvals" };

const LABELS = { pending: "Pending", approved: "Approved", rejected: "Rejected" };
const EMPTY = {
  pending: "No colleges are waiting. Requests submitted from the registration page appear here.",
  approved: "No colleges have been approved yet.",
  rejected: "No requests have been rejected.",
};

async function load(status) {
  if (!isReady("database")) return { status: "unconfigured" };
  try {
    const db = getDb();
    const [items, counts] = await Promise.all([listCollegeRequests(db, status), countCollegeRequests(db)]);
    return { status: items.length ? "ok" : "empty", items, counts };
  } catch {
    return { status: "error" };
  }
}

export default async function CollegeApprovalsPage({ searchParams }) {
  await requireAdmin("/admin/colleges");
  const sp = await searchParams;
  const tab = REQUEST_STATUSES.includes(sp?.status) ? sp.status : "pending";
  const result = await load(tab);

  return (
    <>
      <h1 className={styles.pageTitle}>College approvals</h1>
      <p className={styles.lead}>
        Approving a college lets students with that email domain register. Each student still verifies their own email.
      </p>

      <nav className={styles.tabs} aria-label="Request status">
        {REQUEST_STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "pending" ? "/admin/colleges" : `/admin/colleges?status=${s}`}
            className={styles.tab}
            aria-current={s === tab ? "page" : undefined}
          >
            {LABELS[s]}
            {result.counts ? <span className={styles.tabCount}>{result.counts[s]}</span> : null}
          </Link>
        ))}
      </nav>

      {result.status !== "ok" ? (
        <StatePanel
          variant={result.status}
          title={result.status === "empty" ? `No ${LABELS[tab].toLowerCase()} requests` : undefined}
          body={result.status === "empty" ? EMPTY[tab] : undefined}
        />
      ) : (
        <ul className={styles.requestList}>
          {result.items.map((r) => (
            <li key={r.id} id={`request-${r.id}`} className={styles.request}>
              <div className={styles.requestHead}>
                <span className={styles.tile}>
                  <Icon name="bank" size={24} />
                </span>
                <div className={styles.reviewText}>
                  <h2 className={styles.requestName}>{r.name}</h2>
                  <p>
                    Email domain: <strong>@{r.domain}</strong>
                  </p>
                  <p className={styles.clip}>
                    Website:{" "}
                    <a href={r.website} target="_blank" rel="noopener noreferrer nofollow">
                      {r.website}
                    </a>
                  </p>
                </div>
                <div className={styles.meta}>
                  <p>Submitted {formatDateTime(r.submittedAt)}</p>
                  {r.decidedAt ? (
                    <p>
                      {LABELS[r.status]} {formatDateTime(r.decidedAt)}
                    </p>
                  ) : null}
                </div>
              </div>
              {r.status === "rejected" && r.reason ? <p className={styles.reason}>Reason: {r.reason}</p> : null}
              {r.status === "pending" ? <CollegeDecision id={r.id} name={r.name} domain={r.domain} /> : null}
              {r.status === "approved" && r.collegeId ? <RegionSelect collegeId={r.collegeId} region={r.region} /> : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
