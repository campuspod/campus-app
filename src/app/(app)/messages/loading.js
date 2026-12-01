import styles from "@/components/messages/messages.module.scss";

export default function Loading() {
  return (
    <main id="main" className={styles.page} aria-busy="true">
      <h1 className={styles.title}>Messages</h1>
      <p role="status" className={styles.hint}>
        Loading your conversations…
      </p>
    </main>
  );
}
