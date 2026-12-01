import { PublicHeader } from "@/components/layout/PublicHeader";
import { LandingFooter, LandingView } from "@/components/landing/LandingView";
import landing from "@/components/landing/landing.module.scss";
import { getBrand, getSiteContent } from "@/lib/server/settings";
import { getLeaderboardPreview } from "@/lib/server/loaders";
import { SITE_DESCRIPTION, siteUrl } from "@/lib/shared/site";

// Public content is static and revalidated; CMS publishing also invalidates by tag.
export const revalidate = 300;

export const metadata = {
  alternates: { canonical: "/" },
};

export default async function LandingPage() {
  const [brand, content, leaderboard] = await Promise.all([getBrand(), getSiteContent("landing"), getLeaderboardPreview()]);
  const url = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${url}/#org`, name: brand.wordmark, url, logo: `${url}/brand/campus-pod-logo.png` },
      { "@type": "WebSite", "@id": `${url}/#site`, name: brand.wordmark, url, description: SITE_DESCRIPTION, publisher: { "@id": `${url}/#org` }, inLanguage: "en-IN" },
    ],
  };

  return (
    <>
      <div className={landing.landing}>
        <PublicHeader wordmark={brand.wordmark} tone="overlay" />
        <main id="main">
          <LandingView content={content} leaderboard={leaderboard} wordmark={brand.wordmark} />
        </main>
        <LandingFooter wordmark={brand.wordmark} />
      </div>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
