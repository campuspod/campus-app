import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { reportQueue } from "@/lib/server/posts";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { ModerationActions } from "@/components/admin/ModerationActions";
import styles from "../admin.module.scss";

export const metadata = { title: "Moderation" };

const REASON = { spam: "Spam", harassment: "Harassment", plagiarism: "Possible plagiarism", misinformation: "Misinformation", inappropriate: "Inappropriate", other: "Other" };

export default async function ModerationPage() {
  await requireAdmin("/admin/moderation");
  let status = "ok";
  let queue = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      queue = await reportQueue(getDb());
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <h1 className={styles.pageTitle}>Moderation</h1>
      <p className={styles.lead}>Posts reported by members. Removing a post hides it for everyone. Dismissing keeps it and closes its reports. Both are recorded in the audit log.</p>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !queue.length ? <StatePanel variant="empty" title="No open reports" body="Reported posts will appear here." /> : null}
      {queue.length ? (
        <ul className={styles.requestList}>
          {queue.map((r) => (
            <li key={r.postId} id={`report-${r.postId}`} className={styles.request}>
              <div className={styles.requestHead}>
                <span className={styles.tile}>
                  <Icon name="flag" size={24} />
                </span>
                <div className={styles.reviewText}>
                  <h2 className={styles.requestName}>Reported post</h2>
                  <p className={styles.quote}>“{r.text}”</p>
                  <p>
                    By <Link href={`/profile/${r.author.id}`}>{r.author.name}</Link> · Reason: {r.reasons.map((x) => REASON[x] || x).join(", ")}
                  </p>
                  {r.notes.length ? (
                    <ul className={styles.notes}>
                      {r.notes.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className={styles.meta}>
                  <p>
                    {r.count} {r.count === 1 ? "report" : "reports"}
                  </p>
                  <p>Latest {formatDateTime(r.lastAt)}</p>
                  {r.status !== "active" ? <p>Post already {r.status}</p> : null}
                </div>
              </div>
              <ModerationActions postId={r.postId} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
