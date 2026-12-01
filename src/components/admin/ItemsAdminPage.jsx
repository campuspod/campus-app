import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { ITEM_STATUSES, countItems, listItems } from "@/lib/server/content-items";
import { StatePanel } from "@/components/ui/StatePanel";
import { ItemManager } from "./ItemManager";
import styles from "@/app/(admin)/admin/(shell)/admin.module.scss";

const COPY = {
  announcements: {
    title: "Announcements",
    lead: "Short notices shown to signed-in students, to everyone or to one college.",
    noun: "announcement",
  },
  placements: {
    title: "Sponsored placements",
    lead: "Promoted cards in the student home feed. They're always labelled “Sponsored”.",
    noun: "placement",
  },
  opportunities: {
    title: "Opportunities",
    lead: "Real internships, jobs, fellowships, scholarships and programs. Every posting needs its official source link, which students see. Never add a posting you can't verify.",
    noun: "opportunity",
  },
  interviewQuestions: {
    title: "Interview questions",
    lead: "Campus Pod's own interview practice questions with the key points a complete answer covers. Write them yourself, review before publishing, and never copy paid question banks.",
    noun: "question",
  },
};
const TAB_LABELS = { draft: "Drafts", published: "Published", archived: "Archived" };

async function load(kind, status) {
  if (!isReady("database")) return { status: "unconfigured" };
  try {
    const db = getDb();
    const [items, counts, colleges] = await Promise.all([
      listItems(db, kind, status),
      countItems(db, kind),
      db.collection("colleges").find({ status: "approved" }, { projection: { name: 1 } }).sort({ name: 1 }).limit(500).toArray(),
    ]);
    return { status: "ok", items, counts, colleges: colleges.map((c) => ({ id: String(c._id), name: c.name })) };
  } catch {
    return { status: "error" };
  }
}

/** Shared admin page for announcements, placements and opportunities (F20). */
export async function ItemsAdminPage({ kind, path, searchParams }) {
  await requireAdmin(path);
  const sp = await searchParams;
  const tab = ITEM_STATUSES.includes(sp?.status) ? sp.status : "draft";
  const result = await load(kind, tab);
  const copy = COPY[kind];

  return (
    <>
      <h1 className={styles.pageTitle}>{copy.title}</h1>
      <p className={styles.lead}>{copy.lead}</p>
      {result.status !== "ok" ? (
        <StatePanel variant={result.status} />
      ) : (
        <>
          <nav className={styles.tabs} aria-label={`${copy.title} status`}>
            {ITEM_STATUSES.map((s) => (
              <Link
                key={s}
                href={s === "draft" ? path : `${path}?status=${s}`}
                className={styles.tab}
                aria-current={s === tab ? "page" : undefined}
              >
                {TAB_LABELS[s]}
                <span className={styles.tabCount}>{result.counts[s]}</span>
              </Link>
            ))}
          </nav>
          <ItemManager kind={kind} tab={tab} noun={copy.noun} items={result.items} colleges={result.colleges} />
        </>
      )}
    </>
  );
}
