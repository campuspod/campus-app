import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { activeItemsFor } from "@/lib/server/content-items";
import { isProfileComplete } from "@/lib/server/profiles";
import { todayCard } from "@/lib/server/sprints";
import { loadHomeRail } from "@/lib/server/home-rail";
import { Icon } from "@/components/admin/icons";
import { StatePanel } from "@/components/ui/StatePanel";
import { PromotedCard } from "@/components/cms/PromotedCard";
import { formatDateTime } from "@/lib/shared/format";
import { feed } from "@/lib/server/posts";
import { Composer } from "@/components/feed/Composer";
import { PostCard } from "@/components/feed/PostCard";
import { HomeRail } from "@/components/home/HomeRail";
import styles from "./home.module.scss";

export const metadata = { title: "Home feed" };

const EMPTY_RAIL = {
  rankings: { college: [], region: [], india: [], colleges: [] },
  events: [],
  activity: { dsa: 0, quizzes: 0, modules: 0, total: 0, goal: 10, pct: 0 },
};

async function loadHomeData(user, before) {
  if (!isReady("database")) return { status: "unconfigured", rail: EMPTY_RAIL };
  try {
    const db = getDb();
    const [announcements, placements, profileDone, posts, today, rail] = await Promise.all([
      activeItemsFor(db, "announcements", user),
      activeItemsFor(db, "placements", user),
      isProfileComplete(db, user.id),
      feed(db, user, { before }),
      todayCard(db, user.id).catch(() => null),
      loadHomeRail(db, user),
    ]);
    return { status: "ok", announcements, placements, profileDone, posts, today, rail };
  } catch {
    return { status: "error", rail: EMPTY_RAIL };
  }
}

function AnnouncementLink({ href }) {
  const external = href.startsWith("https://");
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      Read more<span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href}>Read more</Link>
  );
}

/** Placement Sprint: one task for today (only for students with an active sprint). */
function TodayCard({ card }) {
  if (card.done) {
    return (
      <section className={styles.today} aria-labelledby="today-title">
        <p className={styles.todayEyebrow}>
          <Icon name="rocket" size={15} /> {card.roleLabel} sprint
        </p>
        <h2 id="today-title" className={styles.todayTitle}>
          Practice done — finish your deliverable
        </h2>
        <Link href="/learning/sprint/deliverable" className={styles.setupBtn}>
          Continue <Icon name="arrow" size={16} />
        </Link>
      </section>
    );
  }
  return (
    <section className={styles.today} aria-labelledby="today-title">
      <p className={styles.todayEyebrow}>
        <Icon name="rocket" size={15} /> Today · {card.roleLabel} sprint · Day {card.day} of 7
      </p>
      <h2 id="today-title" className={styles.todayTitle}>
        {card.title}
      </h2>
      <p className={styles.todayMeta}>
        <Icon name="clock" size={15} /> About {card.minutes} min
        {card.carriedFrom ? ` · moved from Day ${card.carriedFrom}` : ""}
        {card.followUp ? " · follow-up" : ""}
      </p>
      <p className={styles.todayWhy}>{card.why}</p>
      <Link href={card.href} className={styles.setupBtn}>
        Continue <Icon name="arrow" size={16} />
      </Link>
    </section>
  );
}

export default async function HomePage({ searchParams }) {
  const user = await requireUser("/home");
  const sp = await searchParams;
  const before = typeof sp?.before === "string" ? sp.before.slice(0, 80) : undefined;
  const cms = await loadHomeData(user, before);
  const placements = cms.status === "ok" ? cms.placements : [];

  return (
    <main id="main" className={styles.page} data-rail="" data-home="true">
      <div className={styles.feed}>
        <h1 className="visually-hidden">Home feed</h1>

        {cms.status === "ok" && cms.today ? <TodayCard card={cms.today} /> : null}

        {cms.status === "ok" && !cms.profileDone ? (
          <section className={styles.setup} aria-labelledby="setup-banner-title">
            <div className={styles.setupCopy}>
              <h2 id="setup-banner-title" className={styles.setupTitle}>
                Complete your profile
              </h2>
              <p className={styles.setupBody}>Add your skills, projects and achievements to get better matches.</p>
            </div>
            <Link href="/profile/setup" className={styles.setupBtn}>
              Set up profile <Icon name="arrow" size={15} />
            </Link>
          </section>
        ) : null}

        {cms.status === "ok" && cms.announcements.length ? (
          <section aria-labelledby="announcements-title" className={styles.announcements}>
            <h2 id="announcements-title" className="visually-hidden">
              Announcements
            </h2>
            <ul>
              {cms.announcements.map((a) => (
                <li key={a.id} className={styles.announcement}>
                  <p className={styles.annTitle}>{a.title}</p>
                  <p className={styles.annBody}>{a.body}</p>
                  <p className={styles.annMeta}>
                    {formatDateTime(a.startsAt)}
                    {a.link ? <> · <AnnouncementLink href={a.link} /></> : null}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {cms.status === "ok" ? (
          <Composer user={{ name: user.name, email: user.email, image: user.image || null }} photosReady={isReady("images")} />
        ) : null}

        {cms.status === "unconfigured" || cms.status === "error" ? <StatePanel variant={cms.status} /> : null}

        {cms.status === "ok" && cms.posts.posts.length ? (
          <section aria-label="Posts" className={styles.posts}>
            {cms.posts.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
            {cms.posts.next ? (
              <Link href={`/home?before=${encodeURIComponent(cms.posts.next)}`} className={`btn btn-outline ${styles.older}`}>
                Load older posts
              </Link>
            ) : (
              <p className={styles.end}>You&apos;re all caught up.</p>
            )}
          </section>
        ) : null}

        {cms.status === "ok" && !cms.posts.posts.length ? (
          before ? (
            <StatePanel variant="empty" title="No older posts" body="You've reached the beginning of your feed." action={{ href: "/home", label: "Back to latest" }} />
          ) : (
            <StatePanel variant="empty" title="Your feed is empty" body="Posts from students at your college and your connections appear here. Share something to get it started." />
          )
        ) : null}
      </div>

      <HomeRail rankings={cms.rail.rankings} events={cms.rail.events} activity={cms.rail.activity}>
        {placements.length ? (
          <div className={styles.promotedStack}>
            {placements.map((p) => (
              <PromotedCard key={p.id} item={p} />
            ))}
          </div>
        ) : null}
      </HomeRail>
    </main>
  );
}
