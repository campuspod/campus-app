import Link from "next/link";
import styles from "./StatePanel.module.scss";

const DEFAULT_COPY = {
  empty: { title: "Nothing here yet", body: "Published items will appear here." },
  "no-match": { title: "No matches", body: "Try removing a filter or searching for something else." },
  unconfigured: {
    title: "Not available yet",
    body: "This section needs the platform database, which hasn't been connected yet.",
  },
  error: { title: "Couldn't load this", body: "Something went wrong while loading. Please try again." },
};

const ICONS = {
  empty: "M4 7h16M4 12h10M4 17h7",
  "no-match": "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4",
  unconfigured: "M12 3v4m0 10v4M5 12H3m18 0h-2M7 7 5.5 5.5m13 13L17 17M7 17l-1.5 1.5m13-13L17 7",
  error: "M12 8v5m0 3h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0z",
};

/**
 * Shared state display for empty / no-match / unconfigured / error results.
 * @param {{variant:"empty"|"no-match"|"unconfigured"|"error", title?:string, body?:string,
 *   action?:{href:string,label:string}, compact?:boolean, as?:string}} props
 */
export function StatePanel({ variant, title, body, action, compact = false }) {
  const copy = DEFAULT_COPY[variant];
  return (
    <div
      className={styles.panel}
      data-variant={variant}
      data-compact={compact || undefined}
      role={variant === "error" ? "alert" : "status"}
    >
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[variant]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div>
        <p className={styles.title}>{title || copy.title}</p>
        <p className={styles.body}>{body || copy.body}</p>
        {action ? (
          <Link className={`btn btn-outline btn-sm ${styles.action}`} href={action.href}>
            {action.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Map a loader result status to a StatePanel variant. */
export function variantFor(result) {
  return result.status === "ok" ? null : result.status;
}
