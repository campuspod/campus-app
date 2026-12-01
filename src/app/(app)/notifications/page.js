import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getPrefs, listNotifications, unreadCount } from "@/lib/server/notifications";
import { connectionState } from "@/lib/server/connections";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { ConnectButton } from "@/components/profile/ConnectButton";
import { relativeTime } from "@/components/feed/LinkifiedText";
import { MarkAllRead, PrefsForm } from "@/components/notifications/NotificationControls";
import styles from "@/components/notifications/notifications.module.scss";

export const metadata = { title: "Notifications & settings" };

const CATEGORY = {
  team: { label: "Team", icon: "people" },
  hackathon: { label: "Hackathon", icon: "trophy" },
  event: { label: "Event", icon: "calendar" },
  social: { label: "Post", icon: "doc" },
  quiz: { label: "Quiz", icon: "clipboard" },
  reward: { label: "Reward", icon: "gift" },
};

const ACTION = {
  connection_request: "View profile",
  connection_accepted: "View profile",
  team_request: "Review request",
  team_accepted: "View team",
  team_declined: "View team",
  team_removed: "My teams",
  registration_approved: "Open hackathon",
  registration_rejected: "View hackathon",
  results_published: "View scores",
  judge_assigned: "Start judging",
  event_cancelled: "View event",
  post_like: "View post",
  post_comment: "View post",
  reward_awarded: "View reward",
};

export default async function NotificationsPage({ searchParams }) {
  const user = await requireUser("/notifications");
  const sp = await searchParams;
  const unreadOnly = sp?.filter === "unread";
  let status = "ok";
  let items = [];
  let total = 0;
  let unread = 0;
  let prefs = null;
  const pending = new Set();
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      [items, unread, total, prefs] = await Promise.all([
        listNotifications(db, user.id, { unreadOnly }),
        unreadCount(db, user.id),
        db.collection("notifications").countDocuments({ userId: String(user.id) }),
        getPrefs(db, user.id),
      ]);
      // Inline Accept/Decline only while the connection request is still pending.
      for (const n of items.filter((i) => i.type === "connection_request" && i.refId)) {
        if ((await connectionState(db, user.id, n.refId)) === "incoming") pending.add(n.id);
      }
    } catch {
      status = "error";
    }
  }

  return (
    <main id="main" className={styles.page} data-themed="true">
      <h1 className={styles.title}>
        <span className={styles.titleIcon}>
          <Icon name="shield" size={26} />
        </span>
        Notifications &amp; settings
      </h1>
      {status !== "ok" ? <StatePanel variant={status} /> : null}
      {status === "ok" ? (
        <div className={styles.grid}>
          <section className={styles.panel} aria-labelledby="notif-title">
            <h2 id="notif-title" className={styles.panelHead}>
              <Icon name="bell" size={24} /> Notifications
            </h2>
            <div className={styles.toolbar}>
              <nav className={styles.filters} aria-label="Filter notifications">
                <Link href="/notifications" aria-current={!unreadOnly ? "page" : undefined}>
                  All ({total})
                </Link>
                <Link href="/notifications?filter=unread" aria-current={unreadOnly ? "page" : undefined}>
                  Unread ({unread})
                </Link>
              </nav>
              {unread ? <MarkAllRead /> : null}
            </div>
            {items.length ? (
              <ul className={styles.list}>
                {items.map((n) => {
                  const cat = CATEGORY[n.category] || CATEGORY.team;
                  return (
                    <li key={n.id} className={styles.item} data-unread={!n.read || undefined}>
                      {!n.read ? <span className={styles.dot} aria-hidden="true" /> : null}
                      {n.actor && n.category !== "hackathon" && n.category !== "event" ? (
                        <Avatar name={n.actor.name} image={n.actor.image} size={52} />
                      ) : (
                        <span className={styles.icon}>
                          <Icon name={cat.icon} size={26} />
                        </span>
                      )}
                      <div className={styles.body}>
                        <p>
                          <strong>{n.subject}</strong> {n.text}
                        </p>
                        <p className={styles.meta}>
                          <Icon name={cat.icon} size={16} /> {cat.label} · <time dateTime={n.createdAt}>{relativeTime(n.createdAt)}</time>
                          {!n.read ? <span className={styles.unreadTag}>Unread</span> : null}
                        </p>
                      </div>
                      <div className={styles.cta}>
                        {pending.has(n.id) ? (
                          <ConnectButton userId={n.refId} initialState="incoming" name={n.subject} />
                        ) : (
                          <Link href={`/notifications/open/${n.id}`} className="btn btn-outline btn-sm" prefetch={false}>
                            <Icon name="external" size={16} /> {ACTION[n.type] || "Open"}
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className={styles.empty}>
                <StatePanel variant="empty" title={unreadOnly ? "No unread notifications" : "You're all caught up"} body="Connection and team requests, hackathon updates, event changes and replies to your posts appear here." />
              </div>
            )}
          </section>

          <div className={styles.side}>
            <section className={styles.panel} aria-labelledby="prefs-title">
              <h2 id="prefs-title" className={styles.panelHead}>
                <Icon name="bell" size={22} /> Notification preferences
              </h2>
              <PrefsForm initial={prefs} emailAvailable={isReady("email")} />
            </section>
            <section className={styles.panel} aria-labelledby="account-title">
              <h2 id="account-title" className={styles.panelHead}>
                <Icon name="user" size={22} /> Account settings
              </h2>
              <ul className={styles.settings}>
                <li>
                  <Link href="/profile/setup">
                    <span className={styles.icon}>
                      <Icon name="doc" size={20} />
                    </span>
                    <span>
                      <strong>Edit profile</strong>
                      <small>Update your details, bio, skills and links</small>
                    </span>
                    <Icon name="arrow" size={18} />
                  </Link>
                </li>
                <li>
                  <Link href="/forgot-password">
                    <span className={styles.icon}>
                      <Icon name="lock" size={20} />
                    </span>
                    <span>
                      <strong>Change password</strong>
                      <small>We&apos;ll email you a code to set a new password</small>
                    </span>
                    <Icon name="arrow" size={18} />
                  </Link>
                </li>
                <li>
                  <span className={styles.disabled} aria-disabled="true">
                    <span className={styles.icon}>
                      <Icon name="shield" size={20} />
                    </span>
                    <span>
                      <strong>Profile visibility</strong>
                      <small>Profiles are visible to signed-in members only</small>
                    </span>
                    <span className={styles.later}>Later</span>
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      ) : null}
    </main>
  );
}
