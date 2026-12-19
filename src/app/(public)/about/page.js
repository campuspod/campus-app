import Link from "next/link";
import { PublicHeader, PublicFooter } from "@/components/layout/PublicHeader";
import { Icon } from "@/components/admin/icons";
import { JsonLd } from "@/components/public/JsonLd";
import { getBrand } from "@/lib/server/settings";
import { definition, pageGraph, pageMetadata } from "@/lib/shared/seo";
import styles from "@/components/public/info.module.scss";

export const revalidate = 3600;
const SEO = {
  path: "/about",
  title: "About: a verified student platform in India",
  description: "Why Campus Pod exists, what it does for college students, and the principles it is built on: verified colleges, real data only, and privacy by default.",
};
export async function generateMetadata() {
  return pageMetadata({ ...SEO, brand: (await getBrand()).wordmark });
}

const OFFER = [
  { icon: "people", title: "A verified student community", text: "Everyone signs up with a college email from an approved college, so the feed, teams and messages are with real students." },
  { icon: "code", title: "Hackathons, teams and events", text: "Find teammates by role, join hackathons run by verified organizers, and register for campus events in one place." },
  { icon: "layers", title: "Learning that adapts to you", text: "Daily quizzes, company DSA practice, revision at the right time, skill levels from your own work, and a daily study plan." },
  { icon: "briefcase", title: "Placement preparation", text: "Verified opportunities with official links, eligibility checks, application tracking, interview practice and your college's placement office." },
];

const PRINCIPLES = [
  ["Real data only.", "Nothing on Campus Pod is invented: no sample students, scores or postings. Empty sections say so until real activity fills them."],
  ["Verified, not anonymous.", "Colleges are checked against their official websites before they're approved, and opportunities link to their official source."],
  ["Learning, not labels.", "Skill levels and readiness are learning signals from your own work. They are never presented as a chance of getting hired."],
  ["Your data stays yours.", "No ads and no selling data. Download or delete your data any time, and your college sees only anonymous counts unless you ask them to verify something."],
];

export default async function AboutPage() {
  const { wordmark } = await getBrand();
  return (
    <>
      <PublicHeader wordmark={wordmark} tone="overlay" current="about" />
      <main id="main" className={styles.main} data-shell-theme="true">
        <section className={styles.hero} aria-labelledby="about-title">
          <div className={styles.heroInner}>
            <p className={styles.kicker}>About</p>
            <h1 id="about-title" className={styles.h1}>
              Helping college students build real skills and reach real opportunities.
            </h1>
            <p className={styles.lead}>
              Students follow the same static lists whatever they already know, and opportunities are scattered across group chats and notice boards. {wordmark} brings the
              community, practice and placement preparation into one place, and adapts to what each student has actually shown.
            </p>
          </div>
        </section>

        <div className={styles.body}>
          <section className={styles.section} aria-labelledby="what-title">
            <h2 id="what-title" className={styles.h2}>
              What is {wordmark}?
            </h2>
            <p className={styles.p}>
              {definition(wordmark)} More answers are in the <Link href="/faq">FAQ</Link>.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="offer-title">
            <h2 id="offer-title" className={styles.h2}>
              What {wordmark} does
            </h2>
            <ul className={styles.grid}>
              {OFFER.map((o) => (
                <li key={o.title} className={styles.card}>
                  <span className={styles.cardIcon} aria-hidden="true">
                    <Icon name={o.icon} size={20} />
                  </span>
                  <h3 className={styles.cardTitle}>{o.title}</h3>
                  <p className={styles.cardText}>{o.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.section} aria-labelledby="principles-title">
            <h2 id="principles-title" className={styles.h2}>
              What we stand for
            </h2>
            <ol className={styles.list}>
              {PRINCIPLES.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong> {text}
                </li>
              ))}
            </ol>
            <p className={styles.p}>
              Read the <Link href="/community#guidelines">community guidelines</Link>, the <Link href="/terms">Terms of Use</Link> and the{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="colleges-cta-title">
            <h2 id="colleges-cta-title" className={styles.h2}>
              For colleges
            </h2>
            <p className={styles.p}>
              A college&apos;s placement office gets a faculty dashboard: import drives from a CSV, see application progress as anonymous counts, and verify a student&apos;s
              application stage when the student asks. Students can request their college while registering; the team checks the official website before approving it.
            </p>
          </section>

          <section className={styles.cta} aria-labelledby="about-join-title">
            <h2 id="about-join-title" className={styles.ctaTitle}>
              Join your college on {wordmark}.
            </h2>
            <Link href="/register" className={styles.ctaBtn}>
              Get started
            </Link>
          </section>
        </div>
      </main>
      <PublicFooter wordmark={wordmark} />
      <JsonLd data={pageGraph({ ...SEO, brand: wordmark, type: "AboutPage" })} />
    </>
  );
}
