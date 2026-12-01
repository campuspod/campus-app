import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getPlanPage } from "@/lib/server/plan";
import { ROLE_TEMPLATES } from "@/lib/shared/role-templates";
import { PLAN_LANGUAGES, PLAN_TRACKS, WEEKDAYS } from "@/lib/shared/planner";
import { STATUS_LABELS } from "@/lib/shared/mastery";
import { skillByKey } from "@/lib/shared/skills";
import { StatePanel } from "@/components/ui/StatePanel";
import { PageHero } from "@/components/app/PageHero";
import { PlanSettingsForm } from "@/components/plan/PlanSettingsForm";
import { PlanTasks } from "@/components/plan/PlanTasks";
import h from "@/components/hackathons/hackathons.module.scss";
import styles from "@/components/plan/plan.module.scss";

export const metadata = { title: "Study Plan" };

const TEMPLATES = ROLE_TEMPLATES.map((t) => ({ value: t.key, label: t.label }));
const hours = (min) => (min >= 120 ? `${Math.round(min / 6) / 10} hours` : `${min} minutes`);

export default async function PlanPage() {
  const user = await requireUser("/plan");
  let status = "ok";
  let data = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      data = await getPlanPage(getDb(), user.id);
    } catch {
      status = "error";
    }
  }
  const ready = status === "ok" && data.plan;

  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero
        art="plan"
        label="Study Plan"
        title={ready ? `Today: ${data.settings.goalLabel} (${data.settings.goal.track === "job" ? "job" : "internship"})` : "A plan built from what you've actually shown."}
        lead="Reviews that are due, gaps in your goal role and your available time, in one list that fits your day."
      />

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {ready && data.deadline && !data.deadline.feasible ? (
        <p className={styles.warn} role="status">
          Your target date is tight. Covering every goal skill needs about {hours(data.deadline.neededMin)}, and you have about {hours(data.deadline.availableMin)} across {data.deadline.days} study
          day{data.deadline.days === 1 ? "" : "s"}. Required skills alone need about {hours(data.deadline.requiredOnlyMin)}. Focus on those first, or add minutes or days.
        </p>
      ) : null}

      {ready ? (
        <section className={`${styles.card} ${styles.section}`} aria-labelledby="today-title">
          <h2 id="today-title" className={styles.heading}>
            Today&apos;s plan
          </h2>
          {data.plan.restDay ? (
            <p className={styles.hint}>Today isn&apos;t one of your study days, so nothing is planned. Due reviews wait for your next study day.</p>
          ) : !data.plan.tasks.length ? (
            <p className={styles.hint}>Nothing to plan: no reviews are due and your goal skills are already demonstrated. Try a harder Company DSA problem.</p>
          ) : (
            <PlanTasks key={`${data.plan.day}-${data.plan.version}`} plan={data.plan} />
          )}
        </section>
      ) : null}

      {ready ? (
        <section className={`${styles.card} ${styles.section}`} aria-labelledby="week-title">
          <h2 id="week-title" className={styles.heading}>
            This week
          </h2>
          <ul className={styles.week}>
            {data.week.map((d) => (
              <li key={d.day} className={styles.day} data-off={d.available ? undefined : true}>
                <span className={styles.dayName}>{d.weekday}</span>
                <span>{d.available ? "Study day" : "Rest day"}</span>
                <span>
                  {d.reviews} review{d.reviews === 1 ? "" : "s"} due
                </span>
              </li>
            ))}
          </ul>
          <h3 className={styles.heading}>Goal skills</h3>
          <ul className={styles.goals}>
            {data.goalSkills.map((g) => (
              <li key={g.key} className={styles.goal}>
                {skillByKey(g.key)?.label || g.key} · {g.level} · {STATUS_LABELS[g.status]}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "ok" ? (
        <section className={`${styles.card} ${styles.section}`} aria-labelledby="settings-title">
          {ready ? (
            <details>
              <summary className={styles.heading} id="settings-title">
                Plan settings
              </summary>
              <PlanSettingsForm templates={TEMPLATES} tracks={PLAN_TRACKS} languages={PLAN_LANGUAGES} weekdays={WEEKDAYS} initial={data.settings} />
            </details>
          ) : (
            <>
              <h2 id="settings-title" className={styles.heading}>
                Set up your plan
              </h2>
              <PlanSettingsForm templates={TEMPLATES} tracks={PLAN_TRACKS} languages={PLAN_LANGUAGES} weekdays={WEEKDAYS} initial={data.settings} />
            </>
          )}
        </section>
      ) : null}
    </main>
  );
}
