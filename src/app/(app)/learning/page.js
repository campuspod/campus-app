import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady, SERVICE_MESSAGES } from "@/lib/server/readiness";
import { getAnalysis, listAnalyses, listResumes } from "@/lib/server/learning";
import { loadSprint, NEXT_RULES, sprintSetupData } from "@/lib/server/sprints";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { PageHero } from "@/components/app/PageHero";
import hero from "@/components/app/page-hero.module.scss";
import { LearningSetup } from "@/components/learning/LearningSetup";
import { DeleteAnalysis } from "@/components/learning/ReportActions";
import { SprintSetup } from "@/components/learning/SprintSetup";
import { SprintPlan } from "@/components/learning/SprintPlan";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "Personalized Learning", robots: { index: false, follow: false } };

export default async function LearningPage({ searchParams }) {
  const user = await requireUser("/learning");
  const sp = await searchParams;
  if (!isReady("learning")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <h1 className={styles.title}>Personalized Learning</h1>
        <StatePanel variant="unconfigured" body={SERVICE_MESSAGES.learning} />
      </main>
    );
  }
  let resumes = [];
  let analyses = [];
  let prefill = null;
  let sprint = { active: null, last: null };
  let setup = [];
  try {
    const db = getDb();
    [resumes, analyses, sprint, setup] = await Promise.all([listResumes(db, user.id), listAnalyses(db, user.id), loadSprint(db, user.id), sprintSetupData(db, user.id)]);
    if (typeof sp?.from === "string") {
      const prev = await getAnalysis(db, user.id, sp.from);
      if (prev) prefill = { resumeId: prev.resumeId, opportunity: prev.target.opportunity, role: prev.target.role, jd: prev.target.jd || "" };
    }
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <h1 className={styles.title}>Personalized Learning</h1>
        <StatePanel variant="error" />
      </main>
    );
  }

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero
        art="learning"
        label="Personalized learning"
        title="Your résumé, matched to the job you want."
        lead="Pick a job, see how well your résumé shows its requirements, fix how you present skills you already have, learn the ones you're missing, then rebuild your résumé and measure the change."
      >
        <a href="#sprint" className={hero.cta}>
          <Icon name="trophy" size={16} /> 7-day Placement Sprint
        </a>
        <Link href="/practice" className={hero.ctaGhost}>
          Question Practice <Icon name="arrow" size={16} />
        </Link>
      </PageHero>
      {prefill ? <p className={styles.note}>Rerunning a previous analysis — update the résumé or job description, then analyze again.</p> : null}
      <div className={styles.layout}>
        <LearningSetup resumes={resumes} prefill={prefill} />
        <aside className={styles.history} aria-labelledby="history-title">
          <h2 id="history-title" className={styles.panelTitle}>
            Your reports
          </h2>
          {analyses.length ? (
            <ul className={styles.historyList}>
              {analyses.map((a) => (
                <li key={a.id}>
                  <Link href={a.parentId && a.score ? `/learning/compare/${a.id}` : `/learning/${a.id}`} className={styles.historyLink}>
                    <strong>{a.role}</strong>
                    <span>
                      {a.opportunity === "internship" ? "Internship" : "Job"} · {a.resumeName} · {formatDateTime(a.createdAt)}
                    </span>
                    {a.status !== "completed" ? (
                      <span className={styles.failedTag}>Didn&apos;t finish</span>
                    ) : a.score ? (
                      <span className={styles.scoreTag}>
                        {a.score.total}/100{a.parentId ? " · recheck" : a.baselineId === a.id ? " · baseline" : ""}
                      </span>
                    ) : (
                      <span className={styles.muted}>Analyzed before ATS scoring</span>
                    )}
                  </Link>
                  <DeleteAnalysis id={a.id} compact />
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>
              <Icon name="doc" size={16} /> Your saved analyses appear here.
            </p>
          )}
          <p className={styles.historyFoot}>
            <Link href="/practice">Question Practice</Link>
          </p>
        </aside>
      </div>

      <h2 className={styles.sectionTitle} id="sprint">
        7-day Placement Sprint
      </h2>
      {sprint.active ? (
        <SprintPlan sprint={sprint.active} focusId={typeof sp?.task === "string" ? sp.task : null} rules={NEXT_RULES} />
      ) : (
        <>
          {sprint.last?.status === "completed" ? (
            <p className={styles.sprintDone} role="status">
              <Icon name="trophy" size={18} /> You finished your {sprint.last.roleLabel} sprint.{" "}
              <Link href="/learning/sprint/deliverable">See your evidence</Link>
            </p>
          ) : null}
          <SprintSetup analyses={setup} />
        </>
      )}
    </main>
  );
}
