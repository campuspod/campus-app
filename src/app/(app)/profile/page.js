import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";

export const metadata = { title: "My profile" };

export default async function MyProfilePage() {
  const user = await requireUser("/profile");
  redirect(`/profile/${user.id}`);
}
