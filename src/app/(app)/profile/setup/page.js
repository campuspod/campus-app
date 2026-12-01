import { redirect } from "next/navigation";
import { hasRole, requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getOwnProfileForm } from "@/lib/server/profiles";
import { StatePanel } from "@/components/ui/StatePanel";
import { ProfileForm } from "@/components/profile/ProfileForm";
import styles from "@/components/profile/profile.module.scss";

export const metadata = { title: "Set up your profile" };

export default async function ProfileSetupPage() {
  const user = await requireUser("/profile/setup");
  // F33: admins have a staff profile in the admin console, not the student profile.
  if (hasRole(user, "admin")) redirect("/admin/profile");
  let result;
  if (!isReady("database")) result = { status: "unconfigured" };
  else {
    try {
      result = { status: "ok", ...(await getOwnProfileForm(getDb(), user)) };
    } catch {
      result = { status: "error" };
    }
  }
  return (
    <main id="main" className={styles.setupPage} data-themed="true">
      <h1 className={styles.setupTitle}>
        Set up your <span className={styles.underline}>profile</span>
      </h1>
      <p className={styles.setupLead}>Introduce yourself to future teammates.</p>
      {result.status === "ok" ? (
        <ProfileForm
          initial={result.values}
          college={result.college}
          uploadsReady={isReady("uploads")}
          photosReady={isReady("images")}
          image={user.image || null}
          completed={result.completed}
        />
      ) : (
        <StatePanel variant={result.status} />
      )}
    </main>
  );
}
