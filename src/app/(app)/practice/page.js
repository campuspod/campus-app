import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { practiceSet } from "@/lib/server/learning-progress";
import { moduleFor } from "@/lib/shared/learning-modules";
import { SKILLS, skillByKey } from "@/lib/shared/skills";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { PageHero } from "@/components/app/PageHero";
import styles from "@/components/learning/learning.module.scss";

export const metadata = { title: "Question Practice", robots: { index: false, follow: false } };

const DIFFS = ["easy", "medium", "hard"];
const STATUS = { not_found: "not in your résumé", needs_evidence: "weak evidence" };

export default async function PracticePage({ searchParams }) {
  const user = await requireUser("/practice");
  const sp = await searchParams;
  const skill = typeof sp?.skill === "string" && skillByKey(sp.skill) ? sp.skill : "";
  const difficulty = DIFFS.includes(sp?.difficulty) ? sp.difficulty : "";
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <h1 className={styles.title}>Question Practice</h1>
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let set;
  try {
    set = await practiceSet(getDb(), user.id, { skill, difficulty });
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <h1 className={styles.title}>Question Practice</h1>
        <StatePanel variant="error" />
      </main>
    );
  }
  const options = [...new Map([...set.gaps.map((g) => [g.key, `${g.label} — your gap`]), ...SKILLS.map((s) => [s.key, s.label])]).entries()];

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero
        art="practice"
        label="Question practice"
        title="Sharpen the skills that matter."
        lead={`${set.role ? `A recommended set for the gaps in your latest ${set.role} report.` : "Practise with published Quiz Hub quizzes and Company DSA problems."} Quiz scores and ranked DSA submissions keep their usual rules.`}
      />

      <form className={styles.practiceFilters} action="/practice">
        <div className="field">
          <label className="label" htmlFor="pf-skill">
            Skill
          </label>
          <select id="pf-skill" name="skill" className="input" defaultValue={skill}>
            <option value="">{set.gaps.length ? "All my current gaps" : "Choose a skill"}</option>
            {options.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="pf-diff">
            Difficulty (coding)
          </label>
          <select id="pf-diff" name="difficulty" className="input" defaultValue={difficulty}>
            <option value="">Any</option>
            {DIFFS.map((d) => (
              <option key={d} value={d}>
                {d[0].toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-outline">
          Show
        </button>
      </form>

      {!set.groups.length ? (
        <StatePanel variant="empty" title="No recommended set yet" body="Analyze your résumé against a job, or choose a skill above, to see practice questions for it." action={{ href: "/learning", label: "Analyze my résumé" }} />
      ) : (
        set.groups.map((g) => (
          <section key={g.key} className={styles.panel} aria-labelledby={`pg-${g.key}`}>
            <div className={styles.skillHead}>
              <h2 id={`pg-${g.key}`} className={styles.panelTitle}>
                {g.label}
              </h2>
              {g.status ? <span className={styles.status} data-s={g.status}>{STATUS[g.status]}</span> : null}
              {moduleFor(g.key) ? (
                <Link href={`/learning/modules/${g.key}${set.analysisId ? `?a=${set.analysisId}` : ""}`} className={styles.moduleLink}>
                  Open the lesson
                </Link>
              ) : null}
            </div>
            {g.items.length ? (
              <ul className={styles.practiceList}>
                {g.items.map((it) => (
                  <li key={`${it.type}-${it.id}`}>
                    <Link href={it.href} className={styles.practiceItem} data-done={it.done || undefined}>
                      <Icon name={it.type === "quiz" ? "clipboard" : "code"} size={20} />
                      <span>
                        <strong>{it.title}</strong>
                        <small>
                          {it.detail}
                          {it.difficulty ? ` · ${it.difficulty}` : ""}
                        </small>
                        {it.previous ? <small className={styles.previous}>Previous: {it.previous}</small> : null}
                      </span>
                      <Icon name="arrow" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.note}>
                No published questions for {g.label}
                {difficulty ? ` at ${difficulty} difficulty` : ""} yet.{moduleFor(g.key) ? " The lesson's checkpoint is still available." : ""}
              </p>
            )}
            {g.total > g.items.length ? <p className={styles.muted}>Showing {g.items.length} of {g.total}. Narrow the difficulty to see others.</p> : null}
          </section>
        ))
      )}
    </main>
  );
}
