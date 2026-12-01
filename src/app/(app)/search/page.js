import { redirect } from "next/navigation";

export const metadata = { title: "Explore students" };

// Old search URL: forward to Explore students (all colleges), keeping the query.
export default async function SearchRedirect({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q.slice(0, 60) : "";
  redirect(q ? `/students?scope=all&q=${encodeURIComponent(q)}` : "/students");
}
