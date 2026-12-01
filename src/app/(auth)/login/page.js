import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { AuthShell } from "@/components/auth/AuthShell";
import { getSession } from "@/lib/server/auth";
import { getBrand } from "@/lib/server/settings";

export const metadata = {
  title: "Log in",
  description: "Log in with your official college email.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default async function LoginPage() {
  if (await getSession()) redirect("/home");
  const brand = await getBrand();
  return (
    <AuthShell wordmark={brand.wordmark}>
      <Suspense>
        <AuthScreen focus="login" />
      </Suspense>
    </AuthShell>
  );
}
