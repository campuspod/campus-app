import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady, SERVICE_MESSAGES } from "@/lib/server/readiness";
import { getAnalysis } from "@/lib/server/learning";
import { latestDraftFor } from "@/lib/server/resume-builder";
import { progressMap } from "@/lib/server/learning-progress";
import { moduleFor } from "@/lib/shared/learning-modules";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { DeleteAnalysis } from "@/components/learning/ReportActions";
import { BuildButtons, GapActions, Recommendations } from "@/components/learning/ReportTools";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "ATS match report", robots: { index: false, follow: false } };

const STATUS = {
  evidenced: { label: "Evidenced", icon: "check" },
  needs_evidence: { label: "Weak evidence", icon: "flag" },
  not_found: { label: "Not found in résumé", icon: "x" },
};
const LEVEL = { required: "Required", preferred: "Preferred", unclear: "Unclear" };
const SECTION_ORDER = ["Summary", "Skills", "Experience", "Projects", "Achievements"];

export default async function ReportPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/learning/${id}`);
  if (!isReady("learning")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" body={SERVICE_MESSAGES.learning} />
      </main>
    );
  }
  let a;
  let draft = null;
  let progress = {};
  try {
    const db = getDb();
    a = await getAnalysis(db, user.id, id);
    if (a?.status === "completed") [draft, progress] = await Promise.all([latestDraftFor(db, user.id, id), progressMap(db, user.id)]);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  // Missing and not-yours look the same.
  if (!a) notFound();

  const opp = a.target.opportunity === "internship" ? "Internship" : "Job";
  const head = (
    <>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/learning">Personalized Learning</Link> <span aria-hidden="true">/</span> <span aria-current="page">Report</span>
      </nav>
      <div className={styles.reportHead}>
        <div>
          <h1 className={styles.title}>{a.target.role}</h1>
          <p className={styles.lead}>
            {opp} · résumé “{a.resumeName}” · {formatDateTime(a.createdAt)}
          </p>
        </div>
        <div className={styles.headActions}>
          {a.parentId ? (
            <Link href={`/learning/compare/${a.id}`} className="btn btn-outline btn-sm">
              <Icon name="bars" size={16} /> Before / after
            </Link>
          ) : null}
          <Link href={`/learning?from=${a.id}`} className="btn btn-outline btn-sm">
            <Icon name="arrow" size={16} /> Analyze again
          </Link>
          <DeleteAnalysis id={a.id} />
        </div>
      </div>
    </>
  );

  if (a.status !== "completed") {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {head}
        <div className={styles.failed} role="alert">
          <p>
            <strong>This analysis didn&apos;t finish.</strong> {a.error}
          </p>
          <Link href={`/learning?from=${a.id}`} className="btn btn-primary btn-sm">
            Try again
          </Link>
        </div>
      </main>
    );
  }

  if (!a.score) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {head}
        <StatePanel variant="empty" title="Analyzed before ATS scoring" body="This report was made before the Estimated ATS match existed. Analyze again with the job description to get a score, evidence and recommendations." action={{ href: `/learning?from=${a.id}`, label: "Analyze again" }} />
      </main>
    );
  }

  const s = a.score;
  const gaps = a.skills.filter((x) => x.status !== "evidenced");
  // Groups by résumé section, most urgent group first (missing required skills, then weak evidence…).
  const groups = SECTION_ORDER.map((section) => ({ section, items: a.recommendations.filter((r) => r.section === section) }))
    .filter((g) => g.items.length)
    .sort((x, y) => Math.min(...x.items.map((r) => r.priority)) - Math.min(...y.items.map((r) => r.priority)));
  const appliedIds = (draft?.applied || []).filter((x) => x.analysisId === a.id).map((x) => x.refId);

  return (
    <main id="main" className={styles.page} data-themed="true">
      {head}

      <section className={styles.scoreCard} aria-labelledby="score-title">
        <div className={styles.scoreMain}>
          <p id="score-title" className={styles.scoreLabel}>
            Estimated ATS match
          </p>
          <p className={styles.scoreValue}>
            <strong>{s.total}</strong>
            <span>/100</span>
          </p>
          <p className={styles.scoreNote}>
            Campus Pod&apos;s own estimate of how clearly this résumé shows this job&apos;s requirements. Real applicant tracking systems use their own rules. Same résumé + same job description = same score (scoring {s.version}).
          </p>
        </div>
        <ul className={styles.parts} aria-label="Score breakdown">
          {Object.entries(s.parts).map(([k, p]) => (
            <li key={k} className={styles.part} data-empty={p.max === 0 || undefined}>
              <span className={styles.partLabel}>{p.label}</span>
              <span className={styles.partBar} aria-hidden="true">
                <span style={{ width: p.max ? `${Math.round((p.points / p.max) * 100)}%` : 0 }} />
              </span>
              <span className={styles.partPoints}>{p.max ? `${p.points} / ${p.max}` : "Not in this job"}</span>
            </li>
          ))}
        </ul>
      </section>

      <details className={styles.limits}>
        <summary>What we could and couldn&apos;t assess</summary>
        <ul>
          {s.details.limits.map((l) => (
            <li key={l.kind}>
              {l.text}
              {l.examples?.length ? (
                <ul>
                  {l.examples.map((e) => (
                    <li key={e}>“{e}”</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
        <p className={styles.muted}>
          How points work: required skills (40), preferred skills (15), relevant experience and keywords (25), readability (20). Evidenced = used in a project, experience or achievement; weak = only listed. Each requirement counts once, so repeating a word doesn&apos;t change the score.
        </p>
      </details>

      <section className={styles.panel} aria-labelledby="req-title">
        <h2 id="req-title" className={styles.panelTitle}>
          Requirements from the job description
        </h2>
        <ul className={styles.reqList}>
          {a.skills.map((x) => (
            <li key={x.key} className={styles.req} data-s={x.status}>
              <div className={styles.skillHead}>
                <span className={styles.status} data-s={x.status}>
                  <Icon name={STATUS[x.status].icon} size={14} /> {STATUS[x.status].label}
                </span>
                <strong className={styles.skillName}>{x.label}</strong>
                <span className={styles.level} data-level={x.level}>
                  {LEVEL[x.level] || x.level}
                </span>
              </div>
              <div className={styles.reqCols}>
                <div>
                  <p className={styles.recLabel}>Job description</p>
                  <blockquote className={styles.excerpt}>{x.requirement}</blockquote>
                </div>
                <div>
                  <p className={styles.recLabel}>Your résumé</p>
                  {x.excerpt ? (
                    <blockquote className={styles.excerpt}>
                      {x.excerpt}
                      <cite>{x.excerptSection}</cite>
                    </blockquote>
                  ) : (
                    <p className={styles.recNone}>No evidence found — proficiency unknown.</p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.panel} aria-labelledby="rec-title">
        <h2 id="rec-title" className={styles.panelTitle}>
          Résumé recommendations
        </h2>
        <p className={styles.muted}>Missing required skills and weak evidence come first. Suggestions only reuse what your résumé already says; anything new is a blank for you to fill with true facts.</p>
        {groups.length ? <Recommendations analysisId={a.id} groups={groups} initialDraft={draft} appliedIds={appliedIds} /> : <p className={styles.note}>No changes to suggest for this job.</p>}
      </section>

      <section className={styles.panel} aria-labelledby="gaps-title">
        <h2 id="gaps-title" className={styles.panelTitle}>
          Skill gaps
        </h2>
        {gaps.length ? (
          <ul className={styles.gapList}>
            {gaps.map((x) => (
              <li key={x.key} className={styles.gap}>
                <div className={styles.skillHead}>
                  <strong className={styles.skillName}>{x.label}</strong>
                  <span className={styles.level} data-level={x.level}>
                    {LEVEL[x.level] || x.level}
                  </span>
                  <span className={styles.status} data-s={x.status}>
                    {STATUS[x.status].label}
                  </span>
                  {progress[x.key]?.completed ? <span className={styles.doneTag}>Module complete</span> : null}
                </div>
                <p className={styles.muted}>{x.why}</p>
                <GapActions skill={x.key} label={x.label} hasModule={Boolean(moduleFor(x.key))} analysisId={a.id} initialDraft={draft} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.note}>Every requirement has evidence. Focus on wording and results.</p>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="build-title">
        <h2 id="build-title" className={styles.panelTitle}>
          Build my résumé
        </h2>
        <p className={styles.muted}>Make an editable, plain résumé, review each change you applied, download a PDF, then recheck it against this same job description.</p>
        <BuildButtons analysisId={a.id} draftId={draft?.id || null} />
      </section>
    </main>
  );
}
