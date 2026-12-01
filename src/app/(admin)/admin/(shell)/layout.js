import { requireAdmin } from "@/lib/server/admin";
import { getBrand } from "@/lib/server/settings";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const user = await requireAdmin("/admin");
  const brand = await getBrand();
  return (
    <AdminShell brand={brand} user={{ name: user.name, email: user.email }}>
      {children}
    </AdminShell>
  );
}
