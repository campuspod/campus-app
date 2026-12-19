import { SOCIAL_LINKS } from "@/lib/shared/site";

/** Official profiles, shown inside the public footers' link lists (F36). */
export function SocialLinks({ className }) {
  return SOCIAL_LINKS.map((s) => (
    <a key={s.href} href={s.href} className={className} rel="me noopener" target="_blank" aria-label={`${s.label} (opens in a new tab)`}>
      {s.label}
    </a>
  ));
}
