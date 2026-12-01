import { requireUser } from "@/lib/server/auth";
import { getBrand } from "@/lib/server/settings";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata = {
  title: { default: "Judge", template: "%s · Judge" },
  robots: { index: false, follow: false },
};

const NAV = [{ href: "/judge", label: "My assignments", icon: "clipboard", exact: true }];

// Judging is per-hackathon assignment; the page only lists what this user is assigned to.
export default async function JudgeLayout({ children }) {
  const user = await requireUser("/judge");
  const brand = await getBrand();
  return (
    <AdminShell brand={brand} user={{ name: user.name, email: user.email }} roleLabel="Judge" home="/judge" nav={NAV} navLabel="Judge sections" badge>
      {children}
    </AdminShell>
  );
}
