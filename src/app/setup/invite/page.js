import { AuthShell } from "@/components/auth/AuthShell";
import { InviteSetupForm } from "@/components/auth/InviteSetupForm";
import { getBrand } from "@/lib/server/settings";

export const metadata = {
  title: "Accept invite",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InviteSetupPage() {
  const brand = await getBrand();
  return (
    <AuthShell wordmark={brand.wordmark}>
      <InviteSetupForm />
    </AuthShell>
  );
}
