import { AuthShell } from "@/components/auth/AuthShell";
import { OwnerSetupForm } from "@/components/auth/OwnerSetupForm";
import { getBrand } from "@/lib/server/settings";

export const metadata = {
  title: "Owner setup",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OwnerSetupPage() {
  const brand = await getBrand();
  return (
    <AuthShell wordmark={brand.wordmark}>
      <OwnerSetupForm />
    </AuthShell>
  );
}
