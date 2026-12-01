import Link from "next/link";
import styles from "./system.module.scss";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.body}>The page you&apos;re looking for doesn&apos;t exist, has moved, or isn&apos;t available to your account.</p>
      <div className={styles.actions}>
        <Link className="btn btn-primary" href="/">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
