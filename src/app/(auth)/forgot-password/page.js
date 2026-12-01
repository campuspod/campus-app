import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { getBrand } from "@/lib/server/settings";

export const metadata = {
  title: "Reset your password",
  description: "Get a code by email and choose a new password.",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: true },
};

export default async function ForgotPasswordPage() {
  const brand = await getBrand();
  return (
    <AuthShell wordmark={brand.wordmark}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
