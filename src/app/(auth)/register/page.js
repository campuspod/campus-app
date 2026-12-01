import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { RegisterShell } from "@/components/auth/RegisterShell";
import { getSession } from "@/lib/server/auth";
import { getBrand } from "@/lib/server/settings";

export const metadata = {
  title: "Create account",
  description: "Create your account with your verified college email.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: true },
};

export default async function RegisterPage() {
  if (await getSession()) redirect("/home");
  const brand = await getBrand();
  return (
    <RegisterShell wordmark={brand.wordmark}>
      <Suspense>
        <AuthScreen focus="register" />
      </Suspense>
    </RegisterShell>
  );
}
