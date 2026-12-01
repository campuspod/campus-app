import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { isProfileComplete } from "@/lib/server/profiles";
import { StatePanel } from "@/components/ui/StatePanel";
import { TeamForm } from "@/components/teams/TeamForm";
import styles from "@/components/teams/teams.module.scss";

export const metadata = { title: "Create team" };

export default async function CreateTeamPage() {
  const user = await requireUser("/teams/new");
  let state = "ok";
  if (!isReady("database")) state = "unconfigured";
  else {
    try {
      if (!(await isProfileComplete(getDb(), user.id))) state = "profile";
    } catch {
      state = "error";
    }
  }
  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/teams">Find a team</Link> <span aria-hidden="true">/</span> <span aria-current="page">Create team</span>
      </nav>
      <h1 className={styles.pageTitle}>Create team</h1>
      {state === "ok" ? <TeamForm /> : null}
      {state === "profile" ? (
        <StatePanel variant="empty" title="Set up your profile first" body="Teams show their lead's profile, so add yours before creating a team." action={{ href: "/profile/setup", label: "Set up profile" }} />
      ) : null}
      {state === "unconfigured" || state === "error" ? <StatePanel variant={state} /> : null}
    </main>
  );
}
