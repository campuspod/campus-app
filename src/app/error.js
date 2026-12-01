"use client";

import Link from "next/link";
import styles from "./system.module.scss";

/** Route-level error boundary: honest message, retry, no stack traces. */
export default function RouteError({ error, reset }) {
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>Something went wrong</h1>
      <p className={styles.body}>This page couldn&apos;t load. Your data is safe; please try again.</p>
      {error?.digest ? <p className={styles.ref}>Reference: {error.digest}</p> : null}
      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" onClick={() => reset()}>
          Try again
        </button>
        <Link className="btn btn-outline" href="/">
          Home
        </Link>
      </div>
    </main>
  );
}
