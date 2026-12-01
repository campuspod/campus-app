import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { adminQuizzes } from "@/lib/server/quizzes";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import o from "@/components/hackathons/organizer.module.scss";
import styles from "../admin.module.scss";

export const metadata = { title: "Quiz library" };
const STATUS = { draft: "Draft", published: "Published", archived: "Archived" };

export default async function QuizLibraryPage() {
  await requireAdmin("/admin/quizzes");
  let status = "ok";
  let list = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      list = await adminQuizzes(getDb());
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <div className={o.head}>
        <h1 className={styles.pageTitle}>Quiz library</h1>
        <Link href="/admin/quizzes/new" className="btn btn-primary">
          <Icon name="plus" size={20} /> Create quiz
        </Link>
      </div>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !list.length ? <StatePanel variant="empty" title="No quizzes yet" body="Create a daily or weekly quiz. Students see it once it's published and open." action={{ href: "/admin/quizzes/new", label: "Create quiz" }} /> : null}
      {list.length ? (
        <ul className={o.eventList}>
          {list.map((x) => (
            <li key={x.id}>
              <Link href={`/admin/quizzes/${x.id}`} className={o.eventRow}>
                <span className={o.tile}>
                  <Icon name="layers" size={22} />
                </span>
                <span>
                  <span className={o.eventName}>{x.title}</span>
                  <span className={o.muted}>
                    {" "}
                    · {x.kind === "daily" ? "Daily" : "Weekly"} · {x.questionCount} questions · opens {formatDateTime(x.opensAt)} · {x.attempts} attempts
                    {x.average != null ? ` · avg ${x.average}%` : ""}
                  </span>
                </span>
                <span className={o.statusPill} data-status={x.status}>
                  {STATUS[x.status]}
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
