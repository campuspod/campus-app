"use client";

import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/landing/ThemeToggle";

const THEMED_ROUTES = new Set([
  "/home",
  "/rankings",
  "/quizzes",
  "/learning",
  "/practice",
  "/hackathons",
  "/hackathons/my",
  "/students",
  "/teams",
  "/messages",
  "/events",
  "/dsa",
  "/rewards",
  "/opportunities",
  "/skills",
  "/interview",
  "/settings/data",
  "/plan",
  "/revision",
]);

/** Shows the dark/light switch in the app top bar on themed routes (Home, Rankings, Quizzes and the F17 sections). */
export function AppHeaderTheme({ className }) {
  const pathname = usePathname();
  if (!THEMED_ROUTES.has(pathname)) return null;
  return <ThemeToggle className={className} />;
}
