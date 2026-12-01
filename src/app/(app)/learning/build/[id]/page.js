import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady, SERVICE_MESSAGES } from "@/lib/server/readiness";
import { getAnalysis } from "@/lib/server/learning";
import { getDraft, rechecksFor } from "@/lib/server/resume-builder";
import { StatePanel } from "@/components/ui/StatePanel";
import { ResumeBuilder } from "@/components/learning/ResumeBuilder";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "Build my résumé", robots: { index: false, follow: false } };

export default async function BuildPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/learning/build/${id}`);
  if (!isReady("learning")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" body={SERVICE_MESSAGES.learning} />
      </main>
    );
  }
  let draft;
  let analysis = null;
  let rechecks = [];
  try {
    const db = getDb();
    draft = await getDraft(db, user.id, id);
    if (draft) [analysis, rechecks] = await Promise.all([getAnalysis(db, user.id, draft.analysisId), rechecksFor(db, user.id, id)]);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  // Missing and not-yours look the same.
  if (!draft) notFound();

  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/learning">Personalized Learning</Link> <span aria-hidden="true">/</span>
        {analysis ? (
          <>
            {" "}
            <Link href={`/learning/${analysis.id}`}>Report</Link> <span aria-hidden="true">/</span>
          </>
        ) : null}{" "}
        <span aria-current="page">Build my résumé</span>
      </nav>
      <h1 className={styles.title}>Build my résumé</h1>
      <p className={styles.lead}>A plain, single-column résumé that reads well for people and applicant tracking systems. Everything here comes from you; review each applied change before you save.</p>
      <ResumeBuilder key={`${draft.id}-${draft.applied.length}`} draft={draft} target={{ role: analysis?.target.role || "your target job" }} rechecks={rechecks} />
    </main>
  );
}
