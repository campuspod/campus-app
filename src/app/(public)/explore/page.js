import Link from "next/link";
import { PublicHeader, PublicFooter } from "@/components/layout/PublicHeader";
import { Icon } from "@/components/admin/icons";
import { JsonLd } from "@/components/public/JsonLd";
import { getBrand } from "@/lib/server/settings";
import { pageGraph, pageMetadata } from "@/lib/shared/seo";
import { getPublishedOpportunities } from "@/lib/server/loaders";
import { HACKATHON_MODES } from "@/lib/shared/hackathon-options";
import { labelFor } from "@/lib/shared/team-options";
import styles from "./explore.module.scss";

export const revalidate = 300;

const SEO = {
  path: "/explore",
  title: "Explore hackathons and campus events",
  description: "Browse published hackathons and campus events open for registration, and find teams recruiting students.",
};
export async function generateMetadata() {
  return pageMetadata({ ...SEO, brand: (await getBrand()).wordmark });
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

const SECTIONS = {
  hackathon: {
    id: "hackathons",
    title: "Hackathons",
    icon: "trophy",
    blurb: "Team competitions with problem statements, judging and results.",
    empty: {
      title: "No hackathons are open right now",
      body: "When a verified organizer publishes a hackathon, it appears here with its dates, mode and registration deadline.",
    },
    path: "hackathons",
  },
  event: {
    id: "events",
    title: "Campus events",
    icon: "calendar",
    blurb: "Talks, workshops and meetups hosted by colleges and student clubs.",
    empty: {
      title: "No events are open right now",
      body: "Published campus events open for registration will appear here, soonest deadline first.",
    },
    path: "events",
  },
};

const UNAVAILABLE = {
  unconfigured: { title: "Listings aren't available yet", body: "Opportunities appear here once the platform is connected." },
  error: { title: "Listings couldn't be loaded", body: "Something went wrong while loading. Please try again in a moment." },
};

function countOf(result) {
  return result.status === "ok" ? result.data.length : 0;
}

function Section({ kind, result }) {
  const sec = SECTIONS[kind];
  const items = result.status === "ok" ? result.data : [];
  const empty = result.status === "ok" || result.status === "empty" ? sec.empty : UNAVAILABLE[result.status];
  return (
    <section id={sec.id} className={styles.section} aria-labelledby={`${sec.id}-title`}>
      <header className={styles.sectionHead}>
        <span className={styles.sectionIcon} aria-hidden="true">
          <Icon name={sec.icon} size={24} />
        </span>
        <div>
          <h2 id={`${sec.id}-title`} className={styles.h2}>
            {sec.title}{" "}
            <span className={styles.count}>{items.length ? `${items.length} open` : "None open"}</span>
          </h2>
          <p className={styles.blurb}>{sec.blurb}</p>
        </div>
      </header>

      {items.length ? (
        <ul className={styles.grid}>
          {items.map((item) => (
            <li key={String(item._id)}>
              {/* Detail pages are for signed-in members; signed-out visitors are sent to log in first. */}
              <Link className={styles.card} href={`/${sec.path}/${String(item._id)}`}>
                <span className={styles.cardKind}>{kind === "hackathon" ? "Hackathon" : "Event"}</span>
                <h3 className={styles.cardTitle}>{item.title}</h3>
                <ul className={styles.facts}>
                  {item.mode ? (
                    <li>
                      <Icon name="laptop" size={16} /> {labelFor(HACKATHON_MODES, item.mode)}
                    </li>
                  ) : null}
                  {item.location ? (
                    <li>
                      <Icon name="pin" size={16} /> {item.location}
                    </li>
                  ) : null}
                  <li>
                    <Icon name="clock" size={16} /> Register by {dateFmt.format(item.registrationClosesAt)}
                  </li>
                </ul>
                <span className={styles.cardCta}>
                  View details <Icon name="arrow" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty} role={result.status === "error" ? "alert" : "status"}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <Icon name={sec.icon} size={26} />
          </span>
          <div className={styles.emptyCopy}>
            <p className={styles.emptyTitle}>{empty.title}</p>
            <p className={styles.emptyBody}>{empty.body}</p>
          </div>
          <Link href="/register" className={styles.emptyCta}>
            Create your account <Icon name="arrow" size={16} />
          </Link>
        </div>
      )}
    </section>
  );
}

export default async function ExplorePage() {
  const [brand, hackathons, events] = await Promise.all([
    getBrand(),
    getPublishedOpportunities("hackathon"),
    getPublishedOpportunities("event"),
  ]);
  const nh = countOf(hackathons);
  const ne = countOf(events);

  return (
    <>
      <PublicHeader wordmark={brand.wordmark} tone="overlay" current="explore" />
      <main id="main" className={styles.main}>
        <section className={styles.hero} aria-labelledby="explore-title">
          <span className={styles.glow} aria-hidden="true" />
          <span className={styles.arc} aria-hidden="true" />
          <div className={styles.heroInner}>
            <h1 id="explore-title" className={styles.h1}>
              Explore <span className={styles.orange}>opportunities</span>
            </h1>
            <p className={styles.lead}>
              Hackathons and campus events published by verified organizers. Create an account with your college email to register.
            </p>
            <nav className={styles.jump} aria-label="Jump to">
              <a href="#hackathons" className={styles.jumpLink}>
                <Icon name="trophy" size={18} />
                <span>Hackathons</span>
                <strong>{nh}</strong>
              </a>
              <a href="#events" className={styles.jumpLink}>
                <Icon name="calendar" size={18} />
                <span>Campus events</span>
                <strong>{ne}</strong>
              </a>
            </nav>
          </div>
        </section>

        <div className={styles.body}>
          <Section kind="hackathon" result={hackathons} />
          <Section kind="event" result={events} />

          <section className={styles.cta} aria-labelledby="cta-title">
            <div>
              <h2 id="cta-title" className={styles.ctaTitle}>
                Don&apos;t miss the <span className={styles.orange}>next one.</span>
              </h2>
              <p className={styles.ctaText}>Join with your college email to register, form a team and follow results live.</p>
            </div>
            <div className={styles.ctaActions}>
              <Link href="/register" className={styles.ctaPrimary}>
                Get Started Free <Icon name="arrow" size={18} />
              </Link>
              <Link href="/login" className={styles.ctaSecondary}>
                Log In
              </Link>
            </div>
          </section>
        </div>
      </main>
      <PublicFooter wordmark={brand.wordmark} />
      <JsonLd data={pageGraph({ ...SEO, brand: brand.wordmark, type: "CollectionPage" })} />
    </>
  );
}
