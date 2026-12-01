import { ItemsAdminPage } from "@/components/admin/ItemsAdminPage";

export const metadata = { title: "Interview questions" };

export default function Page({ searchParams }) {
  return <ItemsAdminPage kind="interviewQuestions" path="/admin/interview" searchParams={searchParams} />;
}
