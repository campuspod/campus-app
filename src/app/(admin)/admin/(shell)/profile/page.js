import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getStaffProfile } from "@/lib/server/profiles";
import { StatePanel } from "@/components/ui/StatePanel";
import { StaffProfileForm } from "@/components/admin/StaffProfileForm";
import styles from "@/app/(admin)/admin/(shell)/admin.module.scss";

export const metadata = { title: "My profile" };

/** F33: an admin's own profile, managed in the admin console (not the student profile setup). */
export default async function AdminProfilePage() {
  const user = await requireAdmin("/admin/profile");
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let initial;
  try {
    initial = await getStaffProfile(getDb(), user);
  } catch {
    return <StatePanel variant="error" />;
  }
  return (
    <>
      <h1 className={styles.pageTitle}>My profile</h1>
      <p className={styles.lead}>
        How you appear to members: your name, photo and designation, with an Admin badge on everything you post or comment. Student sections like skills, projects and achievements
        don&apos;t apply to admins. <Link href={`/profile/${user.id}`}>See your public profile</Link>.
      </p>
      <section className={styles.card}>
        <StaffProfileForm initial={initial} image={user.image || null} photosReady={isReady("images")} />
      </section>
    </>
  );
}
