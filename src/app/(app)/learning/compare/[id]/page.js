import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady, SERVICE_MESSAGES } from "@/lib/server/readiness";
import { compareAnalyses } from "@/lib/server/resume-builder";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "Before and after", robots: { index: false, follow: false } };

const STATUS = { evidenced: "Evidenced", needs_evidence: "Weak evidence", not_found: "Not found" };
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

export default async function ComparePage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/learning/compare/${id}`);
  if (!isReady("learning")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" body={SERVICE_MESSAGES.learning} />
      </main>
    );
  }
  let cmp;
  try {
    cmp = await compareAnalyses(getDb(), user.id, id);
  } catch (e) {
    if (e?.code === "different_job") {
      return (
        <main id="main" className={styles.page} data-themed="true">
          <StatePanel variant="empty" title="These reports can't be compared" body={e.message} action={{ href: `/learning/${id}`, label: "Open the report" }} />
        </main>
      );
    }
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  // Missing, not-yours, or not a recheck all look the same.
  if (!cmp) notFound();

  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/learning">Personalized Learning</Link> <span aria-hidden="true">/</span> <Link href={`/learning/${cmp.before.id}`}>Original report</Link> <span aria-hidden="true">/</span> <span aria-current="page">Before and after</span>
      </nav>
      <h1 className={styles.title}>{cmp.role}: before and after</h1>
      <p className={styles.lead}>Same job description and the same scoring rules, so the change comes only from your résumé.</p>

      <section className={styles.compareCard} aria-label="Score change">
        <div>
          <p className={styles.scoreLabel}>Before</p>
          <p className={styles.scoreValue}>
            <strong>{cmp.before.total}</strong>
            <span>/100</span>
          </p>
          <p className={styles.muted}>
            {cmp.before.resumeName} · {formatDateTime(cmp.before.createdAt)}
          </p>
        </div>
        <div>
          <p className={styles.scoreLabel}>After</p>
          <p className={styles.scoreValue}>
            <strong>{cmp.after.total}</strong>
            <span>/100</span>
          </p>
          <p className={styles.muted}>
            {cmp.after.resumeName} · {formatDateTime(cmp.after.createdAt)}
          </p>
        </div>
        <div className={styles.delta} data-dir={Math.sign(cmp.delta)}>
          <p className={styles.scoreLabel}>Change</p>
          <p className={styles.scoreValue}>
            <strong>{signed(cmp.delta)}</strong>
            <span> points</span>
          </p>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="parts-title">
        <h2 id="parts-title" className={styles.panelTitle}>
          Where the points changed
        </h2>
        <table className={styles.partsTable}>
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Before</th>
              <th scope="col">After</th>
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(cmp.parts).map(([k, p]) => (
              <tr key={k}>
                <th scope="row">{p.label}</th>
                <td>
                  {p.before} / {p.max}
                </td>
                <td>
                  {p.after} / {p.max}
                </td>
                <td data-dir={Math.sign(p.delta)}>{signed(p.delta)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={styles.panel} aria-labelledby="now-title">
        <h2 id="now-title" className={styles.panelTitle}>
          Requirements that now have stronger evidence
        </h2>
        {cmp.improved.length ? (
          <ul className={styles.reqList}>
            {cmp.improved.map((c) => (
              <li key={c.key} className={styles.req} data-s={c.after}>
                <p>
                  <strong>{c.label}</strong>: {STATUS[c.before]} → <strong>{STATUS[c.after]}</strong>
                </p>
                {c.evidence ? <blockquote className={styles.excerpt}>{c.evidence}</blockquote> : null}
                {c.edits.length ? (
                  <p className={styles.muted}>
                    <Icon name="check" size={14} /> From your edit{c.edits.length > 1 ? "s" : ""}: {c.edits.map((e) => `“${e.after}”`).join("; ")}
                  </p>
                ) : (
                  <p className={styles.muted}>From changes you typed in the builder.</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.note}>No requirement changed status. Points can still move through experience and readability.</p>
        )}
        {cmp.generalEdits.length ? (
          <>
            <h3 className={styles.h3}>Other edits that count</h3>
            <ul className={styles.plainList}>
              {cmp.generalEdits.map((e) => (
                <li key={e.id}>
                  “{e.after}” — affects {e.affects}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {cmp.worse.length ? (
          <>
            <h3 className={styles.h3}>Weaker than before</h3>
            <ul className={styles.plainList}>
              {cmp.worse.map((c) => (
                <li key={c.key}>
                  {c.label}: {STATUS[c.before]} → {STATUS[c.after]}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section className={styles.panel} aria-labelledby="left-title">
        <h2 id="left-title" className={styles.panelTitle}>
          Gaps that remain
        </h2>
        {cmp.remaining.length ? (
          <ul className={styles.plainList}>
            {cmp.remaining.map((c) => (
              <li key={c.key}>
                <strong>{c.label}</strong> ({c.level}) — {STATUS[c.after]}.{" "}
                <Link href={`/learning/modules/${c.key}?a=${cmp.after.id}`}>Learn it</Link> · <Link href={`/practice?skill=${c.key}`}>Practise</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.note}>Every requirement in this job description now has evidence.</p>
        )}
        <div className={styles.recActions}>
          <Link href={`/learning/${cmp.after.id}`} className="btn btn-outline btn-sm">
            Open the new report
          </Link>
          {cmp.draftId ? (
            <Link href={`/learning/build/${cmp.draftId}`} className="btn btn-primary btn-sm">
              Keep improving the draft
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
