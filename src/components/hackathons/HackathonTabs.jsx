import Link from "next/link";
import styles from "./hackathons.module.scss";

export function HackathonTabs({ active }) {
  return (
    <nav className={styles.tabs} aria-label="Hackathons">
      <Link href="/hackathons" className={styles.tab} aria-current={active === "discover" ? "page" : undefined}>
        Discover
      </Link>
      <Link href="/hackathons/my" className={styles.tab} aria-current={active === "my" ? "page" : undefined}>
        My Hackathon
      </Link>
    </nav>
  );
}
