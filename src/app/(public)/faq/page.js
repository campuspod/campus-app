import Link from "next/link";
import { PublicHeader, PublicFooter } from "@/components/layout/PublicHeader";
import { JsonLd } from "@/components/public/JsonLd";
import { getBrand } from "@/lib/server/settings";
import { faqItems, pageGraph, pageMetadata } from "@/lib/shared/seo";
import styles from "@/components/public/info.module.scss";

export const revalidate = 3600;
const SEO = {
  path: "/faq",
  title: "FAQ: sign-up, colleges, practice and placements",
  description: "Short answers about Campus Pod: what it is, who can join, how to sign up, how teams, quizzes and DSA practice work, and what your college can see.",
};
export async function generateMetadata() {
  return pageMetadata({ ...SEO, brand: (await getBrand()).wordmark });
}

export default async function FaqPage() {
  const { wordmark } = await getBrand();
  const items = faqItems(wordmark);
  return (
    <>
      <PublicHeader wordmark={wordmark} tone="overlay" current="faq" />
      <main id="main" className={styles.main} data-shell-theme="true">
        <section className={styles.hero} aria-labelledby="faq-title">
          <div className={styles.heroInner}>
            <p className={styles.kicker}>FAQ</p>
            <h1 id="faq-title" className={styles.h1}>
              Frequently asked questions
            </h1>
            <p className={styles.lead}>Joining, practice, placements and your data.</p>
          </div>
        </section>
        <div className={styles.body}>
          {items.map((f) => (
            <section key={f.q} className={styles.section}>
              <h2 className={styles.h2}>{f.q}</h2>
              <p className={styles.p}>{f.a}</p>
            </section>
          ))}
          <p className={styles.p}>
            More detail: <Link href="/about">About</Link>, <Link href="/community">colleges and community guidelines</Link>, <Link href="/terms">Terms of Use</Link> and{" "}
            <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </main>
      <PublicFooter wordmark={wordmark} />
      <JsonLd data={pageGraph({ ...SEO, brand: wordmark, faq: items })} />
    </>
  );
}
