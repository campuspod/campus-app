import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getQuizForEdit } from "@/lib/server/quizzes";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { QuizForm } from "@/components/quizzes/QuizForm";
import { QuizStatusActions } from "@/components/quizzes/QuizStatusActions";
import o from "@/components/hackathons/organizer.module.scss";
import q from "@/components/quizzes/quiz.module.scss";
import styles from "../../admin.module.scss";

export const metadata = { title: "Quiz" };
const STATUS = { draft: "Draft", published: "Published", archived: "Archived" };

export default async function AdminQuizPage({ params }) {
  const { id } = await params;
  await requireAdmin(`/admin/quizzes/${id}`);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let quiz;
  try {
    quiz = await getQuizForEdit(getDb(), id);
  } catch {
    notFound();
  }
  if (!quiz) notFound();
  const v = quiz.values;
  return (
    <>
      <div className={o.head}>
        <h1 className={styles.pageTitle}>{v.title}</h1>
        <span className={o.statusPill} data-status={quiz.status}>
          {STATUS[quiz.status]}
        </span>
      </div>
      <div className={o.statusBar}>
        <p className={o.muted}>
          {v.kind === "daily" ? "Daily" : "Weekly"} · {v.topic} · {v.questions.length} questions · {v.durationMin} min · {formatDateTime(v.opensAt)} → {formatDateTime(v.closesAt)}
        </p>
        <QuizStatusActions quizId={quiz.id} status={quiz.status} />
      </div>
      {quiz.status === "draft" ? (
        <QuizForm initial={v} quizId={quiz.id} version={quiz.version} />
      ) : (
        <ol className={q.readList}>
          {v.questions.map((x) => (
            <li key={x.id} className={q.readItem}>
              <p className={q.prompt}>{x.prompt}</p>
              <ul>
                {x.options.map((opt) => (
                  <li key={opt.id} data-correct={opt.id === x.correctOptionId || undefined}>
                    {opt.id.toUpperCase()}. {opt.text}
                    {opt.id === x.correctOptionId ? " ✓" : ""}
                  </li>
                ))}
              </ul>
              {x.explanation ? <p className={o.muted}>{x.explanation}</p> : null}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
