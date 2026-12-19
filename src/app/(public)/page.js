import { PublicHeader } from "@/components/layout/PublicHeader";
import { LandingFooter, LandingView } from "@/components/landing/LandingView";
import landing from "@/components/landing/landing.module.scss";
import { getBrand, getSiteContent } from "@/lib/server/settings";
import { getLeaderboardPreview } from "@/lib/server/loaders";
import { JsonLd } from "@/components/public/JsonLd";
import { pageGraph, pageMetadata } from "@/lib/shared/seo";
import { SITE_DESCRIPTION } from "@/lib/shared/site";

// Public content is static and revalidated; CMS publishing also invalidates by tag.
export const revalidate = 300;

const seoFor = (wordmark) => ({
  path: "/",
  title: `${wordmark}: hackathons, teams and DSA for college students`,
  description: SITE_DESCRIPTION,
  brand: wordmark,
});
export async function generateMetadata() {
  return pageMetadata({ ...seoFor((await getBrand()).wordmark), absoluteTitle: true });
}

export default async function LandingPage() {
  const [brand, content, leaderboard] = await Promise.all([getBrand(), getSiteContent("landing"), getLeaderboardPreview()]);

  return (
    <>
      <div className={landing.landing}>
        <PublicHeader wordmark={brand.wordmark} tone="overlay" />
        <main id="main">
          <LandingView content={content} leaderboard={leaderboard} wordmark={brand.wordmark} />
        </main>
        <LandingFooter wordmark={brand.wordmark} />
      </div>
      <JsonLd data={pageGraph(seoFor(brand.wordmark))} />
    </>
  );
}
