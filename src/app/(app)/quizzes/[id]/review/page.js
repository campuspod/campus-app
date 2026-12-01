import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getReview } from "@/lib/server/quizzes";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/components/quizzes/quiz.module.scss";

export const metadata = { title: "Review answers" };

export default async function ReviewPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/quizzes/${id}/review`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let r;
  try {
    r = await getReview(getDb(), user.id, id);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!r) notFound();
  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/quizzes">Quiz hub</Link> <span aria-hidden="true">/</span> <span aria-current="page">Review</span>
      </nav>
      <h1 className={styles.title}>{r.title}</h1>
      {r.locked ? (
        <StatePanel variant="empty" title="Submit first" body="Answers and explanations appear after you submit your attempt." action={{ href: `/quizzes/${r.id}`, label: "Go to quiz" }} />
      ) : (
        <>
          <p className={styles.scoreLine}>
            You scored <strong>
              {r.score}/{r.total}
            </strong>
            {r.autoSubmitted ? " · submitted automatically when time ran out" : ""}
          </p>
          <ol className={styles.questions}>
            {r.questions.map((q, i) => {
              const right = q.chosen === q.correctOptionId;
              return (
                <li key={q.id} className={styles.question} data-result={right ? "right" : "wrong"}>
                  <p className={styles.prompt}>
                    <span className={styles.qIndex}>{i + 1}</span> {q.prompt}
                  </p>
                  <ul className={styles.options}>
                    {q.options.map((o) => (
                      <li key={o.id} className={styles.option} data-correct={o.id === q.correctOptionId || undefined} data-chosen={o.id === q.chosen || undefined}>
                        <span className={styles.letter}>{o.id.toUpperCase()}</span>
                        <span>{o.text}</span>
                        {o.id === q.correctOptionId ? <span className={styles.tag}>Correct answer</span> : o.id === q.chosen ? <span className={styles.tagWrong}>Your answer</span> : null}
                      </li>
                    ))}
                  </ul>
                  {!q.chosen ? <p className={styles.muted}>Not answered.</p> : null}
                  {q.explanation ? <p className={styles.explanation}>{q.explanation}</p> : null}
                </li>
              );
            })}
          </ol>
          <Link href="/quizzes" className="btn btn-outline">
            Back to Quiz hub
          </Link>
        </>
      )}
    </main>
  );
}
