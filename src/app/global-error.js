"use client";

import "./globals.scss";
import styles from "./system.module.scss";

/** Last-resort boundary when the root layout itself fails. Must render <html>. */
export default function GlobalError({ error, reset }) {
  return (
    <html lang="en-IN">
      <body>
        <main id="main" className={styles.page}>
          <h1 className={styles.title}>Campus Pod is having trouble</h1>
          <p className={styles.body}>Something went wrong while loading the site. Please try again in a moment.</p>
          {error?.digest ? <p className={styles.ref}>Reference: {error.digest}</p> : null}
          <div className={styles.actions}>
            <button type="button" className="btn btn-primary" onClick={() => reset()}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
