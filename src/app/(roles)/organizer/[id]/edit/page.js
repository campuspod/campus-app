import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getHackathonForEdit, HackathonError } from "@/lib/server/hackathons";
import { HackathonForm } from "@/components/hackathons/HackathonForm";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "@/components/hackathons/organizer.module.scss";

export const metadata = { title: "Edit hackathon" };

export default async function EditHackathonPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/organizer/${id}/edit`);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let h;
  try {
    h = await getHackathonForEdit(getDb(), user, id);
  } catch (err) {
    if (err instanceof HackathonError && (err.status === 404 || err.status === 403)) notFound();
    return <StatePanel variant="error" />;
  }
  return (
    <>
      <h1 className={styles.title}>Edit hackathon</h1>
      {h.status === "archived" ? (
        <StatePanel variant="empty" title="Archived" body="Archived hackathons can't be edited." />
      ) : (
        <HackathonForm initial={h.values} hackathonId={h.id} version={h.version} locked={h.status !== "draft"} />
      )}
    </>
  );
}
