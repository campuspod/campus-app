import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getProblemView } from "@/lib/server/dsa";
import { openAttempt } from "@/lib/server/dsa-attempts";
import { DSA_DIFFICULTIES, DSA_LANGUAGES, VERDICT_LABELS } from "@/lib/shared/dsa-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { CodeWorkspace } from "@/components/dsa/CodeWorkspace";
import styles from "@/components/dsa/dsa.module.scss";

export const metadata = { title: "Solve" };

export default async function SolvePage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/dsa/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.solvePage} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let p;
  let attempt = null;
  try {
    [p, attempt] = await Promise.all([getProblemView(getDb(), user.id, id), openAttempt(getDb(), user.id, id)]);
  } catch {
    return (
      <main id="main" className={styles.solvePage} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!p) notFound();

  return (
    <main id="main" className={styles.solvePage} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/dsa">Company DSA</Link> <span aria-hidden="true">/</span> <span aria-current="page">{p.title}</span>
      </nav>
      <div className={styles.solveGrid}>
        <article className={styles.problem} aria-labelledby="problem-title">
          <h1 id="problem-title" className={styles.previewTitle}>
            {p.title}
          </h1>
          <p className={styles.tags}>
            <span className={styles.topic}>{p.topic}</span>
            <span className={styles.diff} data-diff={p.difficulty}>
              {labelFor(DSA_DIFFICULTIES, p.difficulty)}
            </span>
            {p.companies.length ? <span className={styles.reportedAt}>Reported at</span> : null}
            {p.companies.map((c) => (
              <span key={c} className={styles.company}>
                {c}
              </span>
            ))}
          </p>
          <h2 className={styles.h3}>Problem</h2>
          <p className={styles.statement}>{p.statement}</p>
          {p.examples.map((ex, i) => (
            <section key={i} aria-label={`Example ${i + 1}`}>
              <h2 className={styles.h3}>Example {p.examples.length > 1 ? i + 1 : ""}</h2>
              <dl className={styles.example}>
                <dt>Input:</dt>
                <dd>
                  <pre className={styles.inlinePre}>{ex.input}</pre>
                </dd>
                <dt>Output:</dt>
                <dd>
                  <pre className={styles.inlinePre}>{ex.output}</pre>
                </dd>
              </dl>
              {ex.explanation ? (
                <p>
                  <strong>Explanation:</strong> {ex.explanation}
                </p>
              ) : null}
            </section>
          ))}
          {p.constraints ? (
            <>
              <h2 className={styles.h3}>Constraints</h2>
              <pre className={styles.pre}>{p.constraints}</pre>
            </>
          ) : null}
          <p className={styles.muted}>Time limit: {p.timeLimitMs / 1000}s · Read from standard input, write to standard output.</p>
          {p.history.length ? (
            <>
              <h2 className={styles.h3}>Your submissions</h2>
              <ul className={styles.history}>
                {p.history.map((h) => (
                  <li key={h.id} data-verdict={h.verdict}>
                    <strong>{VERDICT_LABELS[h.verdict]}</strong> · {h.passed}/{h.total} · {labelFor(DSA_LANGUAGES, h.language)} · {h.kind === "run" ? "sample run" : "submit"} · {formatDateTime(h.createdAt)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </article>
        <CodeWorkspace problemId={p.id} languages={p.languages} drafts={p.drafts} initialLanguage={p.lastLanguage} judgeReady={p.judgeReady}
          samples={(p.sampleTests?.length ? p.sampleTests : p.examples).map((t) => ({ input: t.input, output: t.output }))}
          problem={{ title: p.title, statement: p.statement, constraints: p.constraints, examples: p.examples, timeLimitMs: p.timeLimitMs }}
          initialAttempt={attempt}
        />
      </div>
    </main>
  );
}
