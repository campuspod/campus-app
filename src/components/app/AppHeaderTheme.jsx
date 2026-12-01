"use client";

import { ThemeToggle } from "@/components/landing/ThemeToggle";

/**
 * Dark/light switch in the app top bar. Every member page is themed (owner request 2026-12-01:
 * "sab par banao"), so the switch shows everywhere in the member area.
 */
export function AppHeaderTheme({ className }) {
  return <ThemeToggle className={className} />;
}
