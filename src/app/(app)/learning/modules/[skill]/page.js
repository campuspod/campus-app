import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady, SERVICE_MESSAGES } from "@/lib/server/readiness";
import { getAnalysis } from "@/lib/server/learning";
import { getProgress } from "@/lib/server/learning-progress";
import { latestDraftFor } from "@/lib/server/resume-builder";
import { moduleFor, publicModule } from "@/lib/shared/learning-modules";
import { skillByKey } from "@/lib/shared/skills";
import { StatePanel } from "@/components/ui/StatePanel";
import { ModuleView } from "@/components/learning/ModuleView";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "Learning module", robots: { index: false, follow: false } };

export default async function ModulePage({ params, searchParams }) {
  const { skill } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/learning/modules/${skill}`);
  const meta = skillByKey(skill);
  const label = meta?.label || skill;
  const crumbs = (
    <nav aria-label="Breadcrumb" className={styles.crumbs}>
      <Link href="/learning">Personalized Learning</Link> <span aria-hidden="true">/</span>
      {typeof sp?.a === "string" ? (
        <>
          {" "}
          <Link href={`/learning/${sp.a}`}>Report</Link> <span aria-hidden="true">/</span>
        </>
      ) : null}{" "}
      <span aria-current="page">{label}</span>
    </nav>
  );
  if (!isReady("learning")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {crumbs}
        <StatePanel variant="unconfigured" body={SERVICE_MESSAGES.learning} />
      </main>
    );
  }
  const m = meta ? moduleFor(skill) : null;
  if (!m) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {crumbs}
        <h1 className={styles.title}>{label}</h1>
        <StatePanel variant="empty" title={`No lesson for ${label} yet`} body="Campus Pod hasn't published a learning module for this skill. Published practice questions may still exist." action={{ href: `/practice?skill=${encodeURIComponent(skill)}`, label: "See practice questions" }} />
      </main>
    );
  }
  let progress;
  let analysis = null;
  let draft = null;
  try {
    const db = getDb();
    [progress, analysis, draft] = await Promise.all([
      getProgress(db, user.id, skill),
      typeof sp?.a === "string" ? getAnalysis(db, user.id, sp.a) : null,
      typeof sp?.a === "string" ? latestDraftFor(db, user.id, sp.a) : null,
    ]);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        {crumbs}
        <StatePanel variant="error" />
      </main>
    );
  }
  // The report is optional context; another student's id just behaves as "no report".
  const req = analysis?.skills?.find((s) => s.key === skill);
  const why = req
    ? `The ${analysis.target.role} job ${req.level === "preferred" ? "lists it as nice to have" : req.level === "unclear" ? "mentions it" : "requires it"}: “${req.requirement}”. ${req.why}`
    : `Many entry-level roles ask for ${label}. Open this from a report to see exactly what your target job says.`;

  return (
    <main id="main" className={styles.page} data-themed="true">
      {crumbs}
      <h1 className={styles.title}>{label}</h1>
      <p className={styles.lead}>A Campus Pod lesson: about 15–25 minutes, then a short checkpoint. Your progress is saved.</p>
      <ModuleView module={publicModule(m)} label={label} why={why} analysisId={analysis?.status === "completed" ? analysis.id : null} draft={draft ? { id: draft.id, version: draft.version } : null} initialProgress={progress} />
    </main>
  );
}
