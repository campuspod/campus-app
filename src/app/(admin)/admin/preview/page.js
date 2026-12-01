import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { readSection } from "@/lib/server/cms";
import { getLeaderboardPreview } from "@/lib/server/loaders";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { LandingFooter, LandingView } from "@/components/landing/LandingView";
import landingStyles from "@/components/landing/landing.module.scss";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "./preview.module.scss";

export const metadata = { title: "Draft preview", robots: { index: false, follow: false } };

/** Admin-only render of the landing page with draft brand + landing copy. */
export default async function DraftPreviewPage() {
  await requireAdmin("/admin/preview");
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.fallback}>
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  const db = getDb();
  const [brand, landing, leaderboard] = await Promise.all([
    readSection(db, "brand"),
    readSection(db, "landing"),
    getLeaderboardPreview(),
  ]);
  return (
    <>
      <div className={styles.bar} role="status">
        <span>
          <strong>Draft preview.</strong> Only admins see this. Visitors see the published version.
        </span>
        <Link href="/admin/content" className="btn btn-accent btn-sm">
          Back to editing
        </Link>
      </div>
      <div className={landingStyles.landing} style={{ position: "relative" }}>
        <PublicHeader wordmark={brand.draft.wordmark} tone="overlay" />
        <main id="main">
          <LandingView content={landing.draft} leaderboard={leaderboard} wordmark={brand.draft.wordmark} />
        </main>
        <LandingFooter wordmark={brand.draft.wordmark} />
      </div>
    </>
  );
}
