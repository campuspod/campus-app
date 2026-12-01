import { ItemsAdminPage } from "@/components/admin/ItemsAdminPage";

export const metadata = { title: "Opportunities" };

export default function Page({ searchParams }) {
  return <ItemsAdminPage kind="opportunities" path="/admin/opportunities" searchParams={searchParams} />;
}
