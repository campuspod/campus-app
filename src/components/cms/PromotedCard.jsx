import Link from "next/link";
import { CubeArt } from "@/components/brand/Art";
import styles from "./PromotedCard.module.scss";

function ArcsArt({ className }) {
  return (
    <svg className={className} viewBox="0 0 160 180" aria-hidden="true" focusable="false">
      <path d="M150 10 A140 140 0 0 0 10 150 L150 150 Z" fill="#29ae82" opacity="0.85" />
      <path d="M150 60 A90 90 0 0 0 60 150 L150 150 Z" fill="#0e7d58" opacity="0.9" />
      <path d="M40 40 A110 110 0 0 1 150 150" fill="none" stroke="#1c1917" strokeWidth="3" opacity="0.5" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * S02 "Promoted" card. Paid placements are always labelled "Sponsored"; house
 * promos (our own features) pass a different badge. `preview` renders the CTA as
 * inert text (admin form preview).
 */
export function PromotedCard({ item, preview = false, badge = "Sponsored" }) {
  const external = /^https:\/\//.test(item.link || "");
  const cta = (
    <>
      View details <ArrowIcon />
      {external && !preview ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
    </>
  );
  let action;
  if (preview || !item.link) {
    action = <span className={styles.cta}>{cta}</span>;
  } else if (external) {
    action = (
      <a className={styles.cta} href={item.link} target="_blank" rel="sponsored noopener noreferrer">
        {cta}
      </a>
    );
  } else {
    action = (
      <Link className={styles.cta} href={item.link}>
        {cta}
      </Link>
    );
  }
  return (
    <article className={styles.card} data-theme={item.theme || "burgundy"}>
      <div className={styles.copy}>
        {badge ? <span className={styles.badge}>{badge}</span> : null}
        {item.kind ? <p className={styles.kind}>{item.kind}</p> : null}
        <h3 className={styles.title}>{item.title || "Title"}</h3>
        {action}
      </div>
      {item.art === "cube" ? <CubeArt className={styles.art} /> : null}
      {item.art === "arcs" ? <ArcsArt className={styles.art} /> : null}
    </article>
  );
}
