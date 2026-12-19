import Link from "next/link";
import { LegalPage } from "@/components/public/LegalPage";
import { JsonLd } from "@/components/public/JsonLd";
import { getBrand } from "@/lib/server/settings";
import { pageGraph, pageMetadata } from "@/lib/shared/seo";
import styles from "@/components/public/info.module.scss";

export const revalidate = 3600;
const SEO = {
  path: "/terms",
  title: "Terms of Use",
  description: "The rules for using Campus Pod: accounts, acceptable use, your content, academic honesty, opportunities and our responsibilities.",
};
export async function generateMetadata() {
  return pageMetadata({ ...SEO, brand: (await getBrand()).wordmark });
}

const P = ({ children }) => <p className={styles.p}>{children}</p>;
const L = ({ items }) => (
  <ul className={styles.list}>
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

export default async function TermsPage() {
  const { wordmark } = await getBrand();
  const sections = [
    {
      id: "agreement",
      title: "Agreement",
      body: (
        <P>
          These Terms of Use apply when you visit or use {wordmark} (the website and the member area). By creating an account or using the service you agree to them and to the{" "}
          <Link href="/privacy">Privacy Policy</Link>. If you don&apos;t agree, please don&apos;t use {wordmark}.
        </P>
      ),
    },
    {
      id: "eligibility",
      title: "Who can use Campus Pod",
      body: (
        <>
          <P>
            {wordmark} is for students and staff of colleges. You sign up with your official college email, and your college must be approved by the {wordmark} team. You must be old
            enough to agree to these terms where you live; if you are under 18, use {wordmark} only with the permission of a parent or guardian.
          </P>
          <P>Some roles, such as organizer, judge, faculty (placement office) and admin, are given by the {wordmark} team and come with extra responsibilities.</P>
        </>
      ),
    },
    {
      id: "account",
      title: "Your account",
      body: (
        <L
          items={[
            "Give accurate information and keep it up to date.",
            "Keep your password private. You are responsible for activity on your account.",
            "One person, one account. Don't share an account or sign in as someone else.",
            "Tell us if you think someone else has accessed your account.",
          ]}
        />
      ),
    },
    {
      id: "acceptable-use",
      title: "Acceptable use",
      body: (
        <>
          <P>
            Follow the <Link href="/community#guidelines">community guidelines</Link>. In particular, you must not:
          </P>
          <L
            items={[
              "harass, threaten, impersonate or discriminate against anyone;",
              "post spam, scams, malware, or content that is illegal, sexually explicit or infringes someone else's rights;",
              "collect other users' personal data, or scrape or automate access to the service;",
              "try to break, overload or get around the security of the service, including the code runner;",
              "use the service to cheat in exams, assignments, interviews or online tests.",
            ]}
          />
        </>
      ),
    },
    {
      id: "content",
      title: "Your content",
      body: (
        <>
          <P>
            You keep ownership of what you post (posts, code, comments, profile details, team pages, submissions). You give {wordmark} a non-exclusive, royalty-free licence to
            store, display and share that content inside the service so it works as intended, for example showing your post to other students. The licence ends when you delete the
            content or your account, except for copies other users already shared or that we must keep by law.
          </P>
          <P>You confirm you have the right to post what you share. We may remove content that breaks these terms or the law.</P>
        </>
      ),
    },
    {
      id: "academic",
      title: "Quizzes, practice and academic honesty",
      body: (
        <P>
          Quizzes, DSA practice, revision and interview practice are learning tools. Rankings, skill levels, readiness and study plans are estimates from your own activity. They are
          not grades, certifications or predictions of whether you will be hired. Answers must be your own; we may remove points or results that come from cheating.
        </P>
      ),
    },
    {
      id: "opportunities",
      title: "Opportunities, hackathons and events",
      body: (
        <P>
          Internships, jobs and other opportunities link to the organisation&apos;s official source, and you apply on their site. {wordmark} is not the employer, doesn&apos;t
          run their selection and doesn&apos;t guarantee interviews, offers or placements. Eligibility shown on {wordmark} is guidance from the stated rules and your self-reported
          details; always check the official source. Hackathons and events are run by their organizers under their own rules.
        </P>
      ),
    },
    {
      id: "availability",
      title: "Availability and changes",
      body: (
        <P>
          We work to keep {wordmark} available, but it may sometimes be unavailable or change. Some features depend on outside services (for example email delivery or the code
          runner) and stay switched off until they are ready. We may update these terms; when we make important changes we&apos;ll show a notice, and the date above will change.
        </P>
      ),
    },
    {
      id: "ending",
      title: "Suspension and ending your account",
      body: (
        <P>
          You can stop using {wordmark} at any time and request account deletion from <strong>Settings › Your data</strong>. We may suspend or close accounts that break these
          terms or put other users at risk. Where reasonable we&apos;ll tell you why.
        </P>
      ),
    },
    {
      id: "liability",
      title: "Our responsibility",
      body: (
        <P>
          {wordmark} is provided &quot;as is&quot;. To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, for content posted by other users or
          organizations, or for decisions you make based on the service. Nothing in these terms limits rights you have under applicable consumer law.
        </P>
      ),
    },
    {
      id: "law",
      title: "Governing law",
      body: <P>These terms are governed by the laws of India. Courts in India have jurisdiction over disputes, subject to any rights you have under the law where you live.</P>,
    },
    {
      id: "contact",
      title: "Contact",
      body: (
        <P>
          Questions about these terms? {process.env.CONTACT_EMAIL ? (
            <>
              Write to <a href={`mailto:${process.env.CONTACT_EMAIL}`}>{process.env.CONTACT_EMAIL}</a>.
            </>
          ) : (
            <>For data requests, signed-in users can use <Link href="/settings/data">Settings › Your data</Link>. A public contact address will be listed here.</>
          )}
        </P>
      ),
    },
  ];
  return (
    <>
      <LegalPage
        wordmark={wordmark}
        current="terms"
        kicker="Legal"
        title="Terms of Use"
        lead={`The rules for using ${wordmark}, written to be read. Please read them with the Privacy Policy.`}
        updated="1 December 2026"
        sections={sections}
      />
      <JsonLd data={pageGraph({ ...SEO, brand: wordmark, dateModified: "2026-12-01" })} />
    </>
  );
}
