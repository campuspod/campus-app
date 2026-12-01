import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getBrand } from "@/lib/server/settings";
import { getDb } from "@/lib/server/db";
import { facultyCollegeId } from "@/lib/server/college-dashboard";
import { collegeNameFor } from "@/lib/server/rankings";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata = {
  title: { default: "College dashboard", template: "%s · College" },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/college", label: "Overview", icon: "home", exact: true },
  { href: "/college/rankings", label: "College rankings", icon: "trophy" },
  { href: "/college/placement", label: "Placement", icon: "briefcase" },
];

// Faculty only, and only for the one college an admin assigned (no switcher).
export default async function CollegeLayout({ children }) {
  const user = await requireUser("/college");
  const collegeId = facultyCollegeId(user);
  if (!collegeId) notFound();
  const db = getDb();
  const [brand, name] = await Promise.all([getBrand(), db ? collegeNameFor(db, collegeId).catch(() => null) : null]);
  return (
    <AdminShell brand={brand} user={{ name: user.name, email: user.email }} roleLabel={name ? `Faculty (${name})` : "Faculty"} home="/college" nav={NAV} navLabel="College sections" badge>
      {children}
    </AdminShell>
  );
}
