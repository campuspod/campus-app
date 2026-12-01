import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getTeamForEdit, TeamError } from "@/lib/server/teams";
import { StatePanel } from "@/components/ui/StatePanel";
import { TeamForm } from "@/components/teams/TeamForm";
import styles from "@/components/teams/teams.module.scss";

export const metadata = { title: "Edit team" };

export default async function EditTeamPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/teams/${id}/edit`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let team;
  try {
    team = await getTeamForEdit(getDb(), user.id, id);
  } catch (err) {
    if (err instanceof TeamError && err.status === 403) notFound();
    return (
      <main id="main" className={styles.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!team) notFound();
  return (
    <main id="main" className={styles.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/teams">Find a team</Link> <span aria-hidden="true">/</span> <Link href={`/teams/${team.id}`}>{team.values.name}</Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">Edit</span>
      </nav>
      <h1 className={styles.pageTitle}>Edit team</h1>
      {team.status === "closed" ? (
        <StatePanel variant="empty" title="This team is closed" body="Reopen it from the team page to edit it." action={{ href: `/teams/${team.id}`, label: "Back to team" }} />
      ) : (
        <TeamForm initial={team.values} teamId={team.id} version={team.version} />
      )}
    </main>
  );
}
