import { requireAdmin } from "@/lib/server/admin";
import { isReady } from "@/lib/server/readiness";
import { QuizForm } from "@/components/quizzes/QuizForm";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "../../admin.module.scss";

export const metadata = { title: "Create quiz" };

export default async function NewQuizPage() {
  await requireAdmin("/admin/quizzes/new");
  return (
    <>
      <h1 className={styles.pageTitle}>Create quiz</h1>
      <p className={styles.lead}>Saved as a draft. Publishing locks the questions. Students only see answers after they submit.</p>
      {isReady("database") ? <QuizForm /> : <StatePanel variant="unconfigured" />}
    </>
  );
}
