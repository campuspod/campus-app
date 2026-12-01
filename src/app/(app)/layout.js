import { requireUser, hasRole } from "@/lib/server/auth";
import { getBrand } from "@/lib/server/settings";
import { AppShell } from "@/components/app/AppShell";
import { getDb } from "@/lib/server/db";
import { unreadCount } from "@/lib/server/notifications";
import { requestFlags } from "@/lib/server/features";
import { FEATURES } from "@/lib/shared/features";

// Member area: never indexed, always per-request.
export const metadata = { robots: { index: false, follow: false } };

export default async function MemberLayout({ children }) {
  const user = await requireUser("/home");
  const brand = await getBrand();
  const db = getDb();
  const unread = db ? await unreadCount(db, user.id).catch(() => 0) : 0;
  // F21: sections that are turned off leave the nav. If flags can't be read, nothing is hidden (the section gates still decide).
  const flags = await requestFlags().catch(() => null);
  const hiddenHrefs = flags ? FEATURES.filter((f) => flags[f.key] === false).flatMap((f) => f.pages) : [];
  return (
    <AppShell
      brand={brand}
      user={{ name: user.name, email: user.email, image: user.image || null }}
      isAdmin={hasRole(user, "admin")}
      isFaculty={hasRole(user, "faculty") && Boolean(user.facultyCollegeId)}
      unread={unread}
      hiddenHrefs={hiddenHrefs}
    >
      {children}
    </AppShell>
  );
}
