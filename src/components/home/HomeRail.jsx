"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import styles from "./home-rail.module.scss";

const SCOPES = [
  { id: "college", label: "College" },
  { id: "region", label: "Regional" },
  { id: "india", label: "India" },
];

function formatShortDate(iso) {
  try {
    return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));
  } catch {
    return "";
  }
}

function ProgressRing({ pct }) {
  const size = 68;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.max(0, Math.min(100, pct)) / 100) * circ;
  return (
    <div className={styles.ringWrap} aria-label={`${pct}% weekly goal progress`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={styles.ringSvg} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--app-ring-track)" strokeWidth={stroke} />
        {pct > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--app-accent)"
            strokeWidth={stroke}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </svg>
      <span className={styles.ringLabel}>{pct}%</span>
    </div>
  );
}

/** Right rail widgets on /home backed strictly by live MongoDB queries. */
export function HomeRail({ rankings, events, activity, children }) {
  const initialScope = rankings?.college?.length ? "college" : rankings?.india?.length ? "india" : "college";
  const [scope, setScope] = useState(initialScope);
  const rows = rankings?.[scope] || [];

  return (
    <aside className={styles.rail} aria-label="Campus highlights">
      {/* 1. College Rankings */}
      <section className={styles.card} aria-labelledby="rail-rankings-title">
        <div className={styles.cardHead}>
          <h2 id="rail-rankings-title" className={styles.cardTitle}>
            <Icon name="bars" size={16} className={styles.headIcon} />
            College Rankings
          </h2>
          <Link href="/rankings" className={styles.viewAll}>
            View all →
          </Link>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Ranking scope">
          {SCOPES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={scope === s.id}
              className={styles.tab}
              onClick={() => setScope(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {rows.length ? (
          <ol className={styles.rankList}>
            {rows.map((row) => (
              <li key={row.userId} className={styles.rankRow} data-top={row.rank === 1 || undefined}>
                <span className={styles.rankBadge} data-rank={row.rank}>
                  {row.rank}
                </span>
                <Avatar name={row.name} image={row.image} size={24} />
                <span className={styles.rankName}>{row.name}</span>
                <span className={styles.rankPts}>{row.points.toLocaleString("en-IN")} pts</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.empty}>
            No standings in this scope yet. Take a quiz or solve DSA problems to rank.
          </p>
        )}
      </section>

      {/* 2. Upcoming Events */}
      <section className={styles.card} aria-labelledby="rail-events-title">
        <div className={styles.cardHead}>
          <h2 id="rail-events-title" className={styles.cardTitle}>
            <Icon name="calendar" size={16} className={styles.headIcon} />
            Upcoming Events
          </h2>
          <Link href="/events" className={styles.viewAll}>
            View all →
          </Link>
        </div>

        {events?.length ? (
          <ul className={styles.eventList}>
            {events.map((ev, i) => (
              <li key={ev.id} className={styles.eventRow}>
                <span className={styles.eventTile} data-tone={i % 2 === 0 ? "orange" : "sage"} aria-hidden="true">
                  <Icon name={i % 2 === 0 ? "code" : "trophy"} size={16} />
                </span>
                <div className={styles.eventInfo}>
                  <Link href={`/events/${ev.id}`} className={styles.eventName}>
                    {ev.title}
                  </Link>
                  <p className={styles.eventMeta}>
                    <Icon name="calendar" size={12} /> {formatShortDate(ev.startsAt)} · {ev.location}
                  </p>
                </div>
                <Link href={`/events/${ev.id}`} className={styles.eventBtn}>
                  {ev.registered ? "Joined" : "Register"}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No upcoming events published yet.</p>
        )}
      </section>

      {/* 3. Your Learning Activity */}
      <section className={styles.card} aria-labelledby="rail-learning-title">
        <div className={styles.cardHead}>
          <h2 id="rail-learning-title" className={styles.cardTitle}>
            <Icon name="layers" size={16} className={styles.headIcon} />
            Your Learning Activity
          </h2>
          <Link href="/learning" className={styles.weekPill}>
            This Week
          </Link>
        </div>

        <div className={styles.goalRow}>
          <ProgressRing pct={activity.pct} />
          <div className={styles.goalCopy}>
            <strong>Weekly Learning Goal</strong>
            <span>
              {activity.total} / {activity.goal} activities completed
            </span>
          </div>
        </div>

        <div className={styles.statGrid}>
          <Link href="/dsa" className={styles.statBox}>
            <span className={styles.statTop}>
              <Icon name="code" size={13} />
              <strong>{activity.dsa}</strong>
            </span>
            <span className={styles.statLabel}>DSA Practice</span>
          </Link>
          <Link href="/quizzes" className={styles.statBox}>
            <span className={styles.statTop}>
              <Icon name="question" size={13} />
              <strong>{activity.quizzes}</strong>
            </span>
            <span className={styles.statLabel}>Quizzes</span>
          </Link>
          <Link href="/learning" className={styles.statBox}>
            <span className={styles.statTop}>
              <Icon name="bars" size={13} />
              <strong>{activity.modules}</strong>
            </span>
            <span className={styles.statLabel}>Modules</span>
          </Link>
        </div>
      </section>

      {children}
    </aside>
  );
}
