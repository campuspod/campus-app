import { PublicHeader, PublicFooter } from "@/components/layout/PublicHeader";
import styles from "./info.module.scss";

/**
 * F31 legal page: dark hero band, then a table of contents beside numbered sections.
 * @param {{ wordmark:string, current:string, kicker:string, title:string, lead:string, updated:string,
 *   sections:{ id:string, title:string, body:import("react").ReactNode }[] }} props
 */
export function LegalPage({ wordmark, current, kicker, title, lead, updated, sections }) {
  return (
    <>
      <PublicHeader wordmark={wordmark} tone="overlay" current={current} />
      <main id="main" className={styles.main} data-shell-theme="true">
        <section className={styles.hero} aria-labelledby="legal-title">
          <div className={styles.heroInner}>
            <p className={styles.kicker}>{kicker}</p>
            <h1 id="legal-title" className={styles.h1}>
              {title}
            </h1>
            <p className={styles.lead}>{lead}</p>
            <p className={styles.updated}>Last updated: {updated}</p>
          </div>
        </section>
        <div className={styles.body}>
          <div className={styles.legal}>
            <nav className={styles.toc} aria-labelledby="toc-title">
              <p id="toc-title" className={styles.tocTitle}>
                On this page
              </p>
              <ol>
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className={styles.legalText}>
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className={styles.section} aria-labelledby={`${s.id}-title`}>
                  <h2 id={`${s.id}-title`} className={styles.h2}>
                    {i + 1}. {s.title}
                  </h2>
                  {s.body}
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
      <PublicFooter wordmark={wordmark} />
    </>
  );
}
