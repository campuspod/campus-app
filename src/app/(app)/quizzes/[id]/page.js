import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getAttemptView } from "@/lib/server/quizzes";
import { StatePanel } from "@/components/ui/StatePanel";
import { QuizRunner, StartQuiz } from "@/components/quizzes/QuizRunner";
import styles from "@/components/quizzes/quiz.module.scss";

export const metadata = { title: "Quiz" };

export default async function TakeQuizPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/quizzes/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let view;
  try {
    view = await getAttemptView(getDb(), user.id, id);
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!view) notFound();
  if (view.attempt?.status === "submitted") redirect(`/quizzes/${id}/review`);

  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/quizzes">Quiz hub</Link> <span aria-hidden="true">/</span> <span aria-current="page">{view.title}</span>
      </nav>
      <h1 className={styles.title}>{view.title}</h1>
      <p className={styles.lead}>
        {view.topic} · {view.questionCount} questions · {view.durationMin} minutes
      </p>
      {view.attempt?.status === "in_progress" ? (
        <QuizRunner quizId={view.id} questions={view.questions} deadline={view.attempt.deadline} initialAnswers={view.attempt.answers} />
      ) : view.closed ? (
        <StatePanel variant="empty" title="This quiz is closed" body="It isn't open for new attempts." action={{ href: "/quizzes", label: "Back to Quiz hub" }} />
      ) : (
        <section className={styles.panel} aria-labelledby="before-title">
          <h2 id="before-title" className={styles.panelTitle}>
            Before you start
          </h2>
          <ul className={styles.rules}>
            <li>You get one attempt. The {view.durationMin}-minute timer starts when you press Start.</li>
            <li>Answers save as you pick them. When time runs out, your saved answers are submitted.</li>
            <li>Correct answers and explanations appear after you submit.</li>
          </ul>
          <StartQuiz quizId={view.id} />
        </section>
      )}
    </main>
  );
}
