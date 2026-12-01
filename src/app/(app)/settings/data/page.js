import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { deletionStatus } from "@/lib/server/privacy";
import { StatePanel } from "@/components/ui/StatePanel";
import { PageHero } from "@/components/app/PageHero";
import { DataControls } from "@/components/settings/DataControls";
import h from "@/components/hackathons/hackathons.module.scss";

export const metadata = { title: "Your data" };

export default async function DataPage() {
  const user = await requireUser("/settings/data");
  let deletion = null;
  let status = "ok";
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      deletion = await deletionStatus(getDb(), user.id);
    } catch {
      status = "error";
    }
  }
  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero art="privacy" label="Your data" title="See, download or delete what Campus Pod stores about you." lead="Only you can do this for your account. Every action is recorded in the audit log." />
      {status !== "ok" ? <StatePanel variant={status} /> : <DataControls deletion={deletion} />}
    </main>
  );
}
