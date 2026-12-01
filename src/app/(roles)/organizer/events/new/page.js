import { isReady } from "@/lib/server/readiness";
import { EventForm } from "@/components/events/EventForm";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "Create event" };

export default function NewEventPage() {
  return (
    <>
      <h1 className={styles.title}>Create event</h1>
      <p className={styles.lead}>It&apos;s saved as a draft. Students only see it after you publish.</p>
      {isReady("database") ? <EventForm /> : <StatePanel variant="unconfigured" />}
    </>
  );
}
