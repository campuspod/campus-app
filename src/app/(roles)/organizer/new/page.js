import { HackathonForm } from "@/components/hackathons/HackathonForm";
import { isReady } from "@/lib/server/readiness";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "Create hackathon" };

export default function NewHackathonPage() {
  return (
    <>
      <h1 className={styles.title}>Create hackathon</h1>
      <p className={styles.lead}>It's saved as a draft. Students only see it after you publish.</p>
      {isReady("database") ? <HackathonForm /> : <StatePanel variant="unconfigured" />}
    </>
  );
}
