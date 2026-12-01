import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ensureIndexes } from "@/lib/server/indexes";
import { isReady } from "@/lib/server/readiness";
import { inbox, openThread } from "@/lib/server/messages";
import { StatePanel } from "@/components/ui/StatePanel";
import { Messenger } from "@/components/messages/Messenger";
import { PageHero } from "@/components/app/PageHero";
import styles from "@/components/messages/messages.module.scss";

export const metadata = { title: "Messages", robots: { index: false, follow: false } };

const TABS = ["direct", "requests", "teams"];
const isId = (v) => typeof v === "string" && /^[a-f0-9]{24}$/.test(v);

export default async function MessagesPage({ searchParams }) {
  const sp = await searchParams;
  const kind = sp?.kind === "team" || sp?.kind === "direct" ? sp.kind : null;
  const id = kind && isId(sp?.id) ? sp.id : null;
  const next = id ? `/messages?kind=${kind}&id=${id}` : "/messages";
  const user = await requireUser(next);

  if (!isReady("database")) {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <PageHero compact art="messages" label="Messages" title="Messages" lead="Direct messages, requests and team chats." />
        <StatePanel variant="unconfigured" />
      </main>
    );
  }

  let list = null;
  let current = null;
  let missing = false;
  try {
    const db = getDb();
    await ensureIndexes(db);
    list = await inbox(db, user.id);
    if (id) {
      try {
        current = await openThread(db, user.id, kind, id);
      } catch (err) {
        if (err?.status !== 404) throw err;
        missing = true;
      }
    }
  } catch {
    return (
      <main id="main" className={styles.page} data-themed="true">
        <PageHero compact art="messages" label="Messages" title="Messages" lead="Direct messages, requests and team chats." />
        <StatePanel variant="error" />
      </main>
    );
  }

  // Default tab follows the open conversation, then the URL, then pending requests.
  let tab = TABS.includes(sp?.tab) ? sp.tab : null;
  if (!tab && current) tab = current.thread.kind === "team" ? "teams" : current.thread.state === "pending_in" ? "requests" : "direct";
  if (!tab) tab = list.requestCount && !list.direct.length ? "requests" : "direct";

  return (
    <main id="main" className={styles.page} data-themed="true">
      <PageHero compact art="messages" label="Messages" title="Messages" lead="Direct messages, requests and team chats." />
      <Messenger key={current?.thread.key || "inbox"} initialInbox={list} initial={current} initialTab={tab} missing={missing} />
    </main>
  );
}
