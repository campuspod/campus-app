import { ItemsAdminPage } from "@/components/admin/ItemsAdminPage";

export const metadata = { title: "Announcements" };

export default function Page({ searchParams }) {
  return <ItemsAdminPage kind="announcements" path="/admin/announcements" searchParams={searchParams} />;
}
