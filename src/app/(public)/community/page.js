import Link from "next/link";
import { PublicHeader, PublicFooter } from "@/components/layout/PublicHeader";
import { Icon } from "@/components/admin/icons";
import { JsonLd } from "@/components/public/JsonLd";
import { getBrand } from "@/lib/server/settings";
import { pageGraph, pageMetadata } from "@/lib/shared/seo";
import { getApprovedColleges } from "@/lib/server/loaders";
import styles from "@/components/public/info.module.scss";

// Always fresh: a newly approved college should appear right away (E2E 2026-12-01 found a 5-minute stale list).
export const dynamic = "force-dynamic";
const SEO = {
  path: "/community",
  title: "Student community from verified colleges",
  description: "Students from verified colleges post, team up, join hackathons and learn together on Campus Pod. See the approved colleges and the community guidelines.",
};
export async function generateMetadata() {
  return pageMetadata({ ...SEO, brand: (await getBrand()).wordmark });
}

const PLACES = [
  { icon: "home", title: "Home feed", text: "Share what you're building, ask questions, post code snippets and achievements, and see what students at your college are up to.", href: "/home" },
  { icon: "people", title: "Find a Team", text: "Create a team for a hackathon or side project, list the roles you need, and accept requests from students who fit.", href: "/teams" },
  { icon: "code", title: "Hackathons", text: "Team competitions run by verified organizers, with rounds, submissions, judging and published results.", href: "/hackathons" },
  { icon: "calendar", title: "Events", text: "Talks, workshops and meetups from colleges and student clubs. Register in one click and keep them in My events.", href: "/events" },
  { icon: "chat", title: "Messages", text: "Message your connections and teammates. New conversations start as a request the other person accepts.", href: "/messages" },
  { icon: "bars", title: "Rankings", text: "Monthly standings from quizzes and DSA practice, for students and colleges, published after each month closes.", href: "/rankings" },
];

const GUIDELINES = [
  ["Be respectful.", "Disagree with ideas, not people. No harassment, hate, threats or personal attacks."],
  ["Keep it relevant.", "Posts should help other students learn, build or find opportunities. No spam, chain posts or unrelated promotions."],
  ["Use your own work.", "Share projects and code you wrote or have the right to share, and credit others."],
  ["Be honest in quizzes and DSA.", "Rankings and skill levels only mean something if the answers are your own."],
  ["Protect privacy.", "Don't post anyone's personal details, screenshots of private messages or other people's data."],
  ["Report problems.", "Use Report on any post. Admins review reports; content that breaks these rules is removed, and repeated or serious cases can lead to suspension."],
];

export default async function CommunityPage() {
  const brand = await getBrand();
  const colleges = await getApprovedColleges();
  const list = colleges.status === "ok" ? colleges.data : [];

  return (
    <>
      <PublicHeader wordmark={brand.wordmark} tone="overlay" current="community" />
      <main id="main" className={styles.main} data-shell-theme="true">
        <section className={styles.hero} aria-labelledby="community-title">
          <div className={styles.heroInner}>
            <p className={styles.kicker}>Community</p>
            <h1 id="community-title" className={styles.h1}>
              Students who learn, build and compete together.
            </h1>
            <p className={styles.lead}>
              {brand.wordmark} brings students from verified colleges into one place: a feed for your work and questions, teams for hackathons and projects, events, and practice that
              counts. Everyone signs in with their college email, so you always know who you&apos;re talking to.
            </p>
          </div>
        </section>

        <div className={styles.body}>
          <section className={styles.section} aria-labelledby="where-title">
            <h2 id="where-title" className={styles.h2}>
              Where the community happens
            </h2>
            <ul className={styles.grid}>
              {PLACES.map((p) => (
                <li key={p.title}>
                  <Link href={p.href} className={styles.card}>
                    <span className={styles.cardIcon} aria-hidden="true">
                      <Icon name={p.icon} size={20} />
                    </span>
                    <h3 className={styles.cardTitle}>{p.title}</h3>
                    <p className={styles.cardText}>{p.text}</p>
                    <span className={styles.cardLink}>Open {p.title} →</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className={styles.p}>These sections are for signed-in students. If you aren&apos;t signed in, you&apos;ll be asked to log in first.</p>
          </section>

          <section className={styles.section} aria-labelledby="colleges-title">
            <h2 id="colleges-title" className={styles.h2}>
              Colleges on {brand.wordmark}
              {list.length ? ` (${list.length})` : ""}
            </h2>
            {list.length ? (
              <ul className={styles.colleges}>
                {list.map((c) => (
                  <li key={c.name} className={styles.college}>
                    <span>{c.name}</span>
                    {c.region ? <span className={styles.region}>{c.region}</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.note}>
                {colleges.status === "error"
                  ? "The college list couldn't be loaded right now. Please try again in a moment."
                  : "No colleges are listed yet. Colleges appear here once the Campus Pod team verifies them."}
              </p>
            )}
            <p className={styles.p}>
              Don&apos;t see your college? Start registering with your college email and request it. The team checks the college&apos;s official website before approving it.
            </p>
          </section>

          <section className={styles.section} id="guidelines" aria-labelledby="guidelines-title">
            <h2 id="guidelines-title" className={styles.h2}>
              Community guidelines
            </h2>
            <ol className={styles.list}>
              {GUIDELINES.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong> {text}
                </li>
              ))}
            </ol>
            <p className={styles.p}>
              These guidelines are part of the <Link href="/terms">Terms of Use</Link>. How we handle your data is in the <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </section>

          <section className={styles.cta} aria-labelledby="join-title">
            <h2 id="join-title" className={styles.ctaTitle}>
              Ready to join your college on {brand.wordmark}?
            </h2>
            <Link href="/register" className={styles.ctaBtn}>
              Join with your college email
            </Link>
          </section>
        </div>
      </main>
      <PublicFooter wordmark={brand.wordmark} />
      <JsonLd data={pageGraph({ ...SEO, brand: brand.wordmark })} />
    </>
  );
}
