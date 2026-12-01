import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { EventError, getEventForOrganizer } from "@/lib/server/events";
import { EventForm } from "@/components/events/EventForm";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/organizer/events/${id}/edit`);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let e;
  try {
    e = await getEventForOrganizer(getDb(), user, id);
  } catch (err) {
    if (err instanceof EventError) notFound();
    return <StatePanel variant="error" />;
  }
  return (
    <>
      <h1 className={styles.title}>Edit event</h1>
      {e.status === "cancelled" ? (
        <StatePanel variant="empty" title="Cancelled" body="Cancelled events can't be edited." />
      ) : (
        <EventForm initial={e.values} eventId={e.id} version={e.version} />
      )}
    </>
  );
}
