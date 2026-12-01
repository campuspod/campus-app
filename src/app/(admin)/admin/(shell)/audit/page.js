import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { auditActions, listAudit, parseCursor } from "@/lib/server/audit";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "../admin.module.scss";
import a from "@/components/admin/AuditLog.module.scss";

export const metadata = { title: "Audit log" };

/** F21: read-only view of auditLog, newest first. */
export default async function AuditPage({ searchParams }) {
  await requireAdmin("/admin/audit");
  const sp = await searchParams;
  let status = "ok";
  let actions = [];
  let page = { rows: [], next: null };
  let action = "";
  const before = parseCursor(sp?.before) ? sp.before : "";
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      actions = await auditActions(db);
      action = actions.includes(sp?.action) ? sp.action : "";
      page = await listAudit(db, { action, before });
    } catch {
      status = "error";
    }
  }
  const qs = (extra) => {
    const p = new URLSearchParams();
    if (action) p.set("action", action);
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/audit?${s}` : "/admin/audit";
  };

  return (
    <>
      <h1 className={styles.pageTitle}>Audit log</h1>
      <p className={styles.lead}>Every admin, organizer and moderation action, newest first. This view is read-only. Entries can&apos;t be edited or deleted here.</p>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" ? (
        <>
          <form className={a.filters} action="/admin/audit">
            <div className="field">
              <label className="label" htmlFor="audit-action">
                Action
              </label>
              <select id="audit-action" name="action" className="input" defaultValue={action}>
                <option value="">All actions</option>
                {actions.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-outline btn-sm">
              Filter
            </button>
            {action ? (
              <Link href="/admin/audit" className="btn btn-ghost btn-sm">
                Clear
              </Link>
            ) : null}
          </form>
          {page.rows.length ? (
            <ol className={a.list} aria-label="Audit entries">
              {page.rows.map((r) => (
                <li key={r.id} className={a.row}>
                  <time className={a.when} dateTime={r.at}>
                    {formatDateTime(r.at)}
                  </time>
                  <div className={a.main}>
                    <span className={a.action}>{r.action}</span>
                    <span className={a.who}>
                      {r.actor.name}
                      {r.actor.email ? ` · ${r.actor.email}` : ""}
                    </span>
                    {r.target ? (
                      <span className={a.target}>
                        Target: {r.target.type || "—"} {r.target.id}
                      </span>
                    ) : null}
                    {r.details.length ? (
                      <ul className={a.details}>
                        {r.details.map((d) => (
                          <li key={d.key}>
                            {d.key}: <code>{d.value}</code>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          ) : action || before ? (
            <StatePanel variant="no-match" body="No entries match this filter." action={{ href: "/admin/audit", label: "Show all" }} />
          ) : (
            <StatePanel variant="empty" title="No audit entries yet" body="Admin, organizer and moderation actions are recorded here." />
          )}
          <nav className={a.pager} aria-label="Audit pages">
            {before ? <Link href={qs({})}>← Newest</Link> : <span />}
            {page.next ? <Link href={qs({ before: page.next })}>Older entries →</Link> : null}
          </nav>
        </>
      ) : null}
    </>
  );
}
