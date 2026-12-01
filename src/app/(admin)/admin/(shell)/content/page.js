import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { readSection } from "@/lib/server/cms";
import { CMS_KEYS, CMS_SECTIONS } from "@/lib/shared/cms-fields";
import { StatePanel } from "@/components/ui/StatePanel";
import { ContentSectionForm } from "@/components/admin/ContentSectionForm";
import styles from "../admin.module.scss";

export const metadata = { title: "Site content" };

async function load() {
  if (!isReady("database")) return { status: "unconfigured" };
  try {
    const db = getDb();
    const sections = await Promise.all(CMS_KEYS.map((key) => readSection(db, key)));
    return { status: "ok", sections };
  } catch {
    return { status: "error" };
  }
}

export default async function SiteContentPage() {
  await requireAdmin("/admin/content");
  const result = await load();
  return (
    <>
      <h1 className={styles.pageTitle}>Site content</h1>
      <p className={styles.lead}>
        Edit the site name and landing page copy. Visitors only see a change after you publish it.{" "}
        <Link href="/admin/preview" className={styles.inlineLink}>
          Preview drafts
        </Link>
      </p>
      {result.status !== "ok" ? (
        <StatePanel variant={result.status} />
      ) : (
        result.sections.map((section) => (
          <section key={section.key} className={styles.card} aria-labelledby={`section-${section.key}`}>
            <div className={styles.cardHead}>
              <div>
                <h2 id={`section-${section.key}`} className={styles.cardTitle}>
                  {CMS_SECTIONS[section.key].title}
                </h2>
                <p className={styles.cardSub}>{CMS_SECTIONS[section.key].description}</p>
              </div>
            </div>
            <div className={styles.cardBody}>
              <ContentSectionForm initial={section} />
            </div>
          </section>
        ))
      )}
    </>
  );
}
