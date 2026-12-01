import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getBrand } from "@/lib/server/settings";
import { canOrganize } from "@/lib/server/hackathons";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata = {
  title: { default: "Organizer", template: "%s · Organizer" },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/organizer", label: "My hackathons", icon: "home", exact: true },
  { href: "/organizer/new", label: "Create hackathon", icon: "plus" },
  { href: "/organizer/events", label: "My events", icon: "calendar" },
];

// Organizer area: role granted by an admin. Every action re-checks ownership server-side.
export default async function OrganizerLayout({ children }) {
  const user = await requireUser("/organizer");
  if (!canOrganize(user)) notFound();
  const brand = await getBrand();
  return (
    <AdminShell brand={brand} user={{ name: user.name, email: user.email }} roleLabel="Organizer" home="/organizer" nav={NAV} navLabel="Organizer sections" badge>
      {children}
    </AdminShell>
  );
}
