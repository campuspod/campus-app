import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { adminProblems } from "@/lib/server/dsa";
import { DSA_DIFFICULTIES } from "@/lib/shared/dsa-options";
import { labelFor } from "@/lib/shared/team-options";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import o from "@/components/hackathons/organizer.module.scss";
import styles from "../admin.module.scss";

export const metadata = { title: "DSA library" };
const STATUS = { draft: "Draft", published: "Published", archived: "Archived" };

export default async function DsaLibraryPage() {
  await requireAdmin("/admin/dsa");
  let status = "ok";
  let list = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      list = await adminProblems(getDb());
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <div className={o.head}>
        <h1 className={styles.pageTitle}>DSA library</h1>
        <Link href="/admin/dsa/new" className="btn btn-primary">
          <Icon name="plus" size={20} /> Add DSA problem
        </Link>
      </div>
      {!isReady("judge") ? (
        <p className={o.waiting}>
          <Icon name="clock" size={18} /> The code runner isn&apos;t configured (JUDGE_URL, JUDGE_TOKEN). Students can read problems and save drafts, but code can&apos;t be run yet.
        </p>
      ) : null}
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" && !list.length ? <StatePanel variant="empty" title="No problems yet" body="Add a problem with examples, sample tests and hidden tests, then publish it." action={{ href: "/admin/dsa/new", label: "Add DSA problem" }} /> : null}
      {list.length ? (
        <ul className={o.eventList}>
          {list.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/dsa/${p.id}`} className={o.eventRow}>
                <span className={o.tile}>
                  <Icon name="code" size={22} />
                </span>
                <span>
                  <span className={o.eventName}>{p.title}</span>
                  <span className={o.muted}>
                    {" "}
                    · {p.topic} · {labelFor(DSA_DIFFICULTIES, p.difficulty)} · {p.hiddenCount} hidden tests · {p.solvers} solved
                    {p.companies.length ? ` · ${p.companies.join(", ")}` : ""}
                  </span>
                </span>
                <span className={o.statusPill} data-status={p.status}>
                  {STATUS[p.status]}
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
