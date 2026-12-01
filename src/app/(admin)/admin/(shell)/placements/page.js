import { ItemsAdminPage } from "@/components/admin/ItemsAdminPage";

export const metadata = { title: "Sponsored placements" };

export default function Page({ searchParams }) {
  return <ItemsAdminPage kind="placements" path="/admin/placements" searchParams={searchParams} />;
}
