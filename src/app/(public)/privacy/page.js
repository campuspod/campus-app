import Link from "next/link";
import { LegalPage } from "@/components/public/LegalPage";
import { JsonLd } from "@/components/public/JsonLd";
import { getBrand } from "@/lib/server/settings";
import { pageGraph, pageMetadata } from "@/lib/shared/seo";
import styles from "@/components/public/info.module.scss";

export const revalidate = 3600;
const SEO = {
  path: "/privacy",
  title: "Privacy Policy",
  description: "What Campus Pod collects, why, who can see it, the services that process it, cookies, retention and your rights to export and delete your data.",
};
export async function generateMetadata() {
  return pageMetadata({ ...SEO, brand: (await getBrand()).wordmark });
}

const P = ({ children }) => <p className={styles.p}>{children}</p>;
const L = ({ items }) => (
  <ul className={styles.list}>
    {items.map((t, i) => (
      <li key={i}>{t}</li>
    ))}
  </ul>
);

export default async function PrivacyPage() {
  const { wordmark } = await getBrand();
  const contact = process.env.CONTACT_EMAIL;
  const sections = [
    {
      id: "summary",
      title: "In short",
      body: (
        <L
          items={[
            "We collect what you give us and what you do in the app, to run the service for you.",
            "We don't sell your data and we don't show ads.",
            "Your college's placement office sees anonymous counts, and an application stage only when you ask them to verify it.",
            <>
              You can download or delete your data any time from <strong>Settings › Your data</strong>.
            </>,
          ]}
        />
      ),
    },
    {
      id: "collect",
      title: "What we collect",
      body: (
        <L
          items={[
            <>
              <strong>Account:</strong> name, college email, password (stored only as a secure hash by our sign-in system), your college and role.
            </>,
            <>
              <strong>Profile:</strong> what you add, such as program, graduation year, city, skills, projects, links, photo and résumé text.
            </>,
            <>
              <strong>What you post:</strong> posts, comments, code snippets, team pages, hackathon submissions and messages.
            </>,
            <>
              <strong>Activity:</strong> quiz answers, DSA submissions (including your code), learning progress, revision answers, your study plan, interview-practice answers and
              self-scores, applications you track, events and hackathons you join.
            </>,
            <>
              <strong>Optional details:</strong> CGPA, batch, branch and backlogs, only if you enter them for eligibility checks.
            </>,
            <>
              <strong>Technical:</strong> sign-in sessions and basic security logs (for example rate limiting by IP address).
            </>,
          ]}
        />
      ),
    },
    {
      id: "use",
      title: "Why we use it",
      body: (
        <L
          items={[
            "To run your account and the features you use: feed, teams, events, hackathons, messages, quizzes, DSA, learning and placement tools.",
            "To show your own progress: skill levels, revision schedule, study plan and readiness. These are computed from your own records and are never shared as individual scores.",
            "To keep the community safe: moderation, abuse prevention and security.",
            "To improve the service from aggregated, non-identifying information.",
          ]}
        />
      ),
    },
    {
      id: "who-sees",
      title: "Who can see your information",
      body: (
        <L
          items={[
            "Other signed-in members: your public profile and what you post; teammates and people you message see those conversations.",
            "Your college's placement office (faculty): counts of applications by stage, with numbers under 10 hidden, and an individual application stage only when you press “Ask my placement office to verify”.",
            "Hackathon organizers and judges: your registration and submissions for their hackathon.",
            "The Campus Pod team (admins): to run, support and moderate the service. Admin actions are recorded in an audit log.",
            "Nobody sees your answers, code, skill levels, study plan, interview practice or eligibility details unless described above.",
          ]}
        />
      ),
    },
    {
      id: "processors",
      title: "Services that process data for us",
      body: (
        <>
          <P>We use a small number of providers to run {wordmark}. They process data only to provide their service to us:</P>
          <L
            items={[
              "Database hosting (MongoDB) for all app data.",
              "Image hosting (Cloudinary) for profile photos and photo posts.",
              "Email delivery for sign-up and password codes, when enabled.",
              "A separate, isolated code runner for DSA submissions, when enabled. It receives your code and the test inputs only.",
              "Our web hosting provider.",
            ]}
          />
          <P>We don&apos;t share your data with advertisers, data brokers or employers.</P>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies",
      body: (
        <P>
          We use only the cookies the service needs: a sign-in session cookie that keeps you logged in, and a cookie that remembers your light or dark theme. We don&apos;t use
          advertising or cross-site tracking cookies.
        </P>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <P>
          We keep your data while your account is active. When you delete learning data or your account, we remove it from the live service; backups expire on their own schedule.
          We may keep limited records longer where the law requires it, such as security and audit logs.
        </P>
      ),
    },
    {
      id: "rights",
      title: "Your rights and choices",
      body: (
        <>
          <P>Under India&apos;s Digital Personal Data Protection Act and other laws that apply to you, you can:</P>
          <L
            items={[
              <>
                <strong>Access and download</strong> your data: Settings › Your data › Download my data.
              </>,
              <>
                <strong>Correct</strong> your profile and eligibility details at any time.
              </>,
              <>
                <strong>Delete</strong> your learning and placement data instantly, or request deletion of your whole account, from Settings › Your data.
              </>,
              <>
                <strong>Withdraw consent</strong> for optional processing, for example stop the study plan, which deletes it.
              </>,
            ]}
          />
          <P>
            Downloading or deleting needs a recent sign-in, to protect your account. <Link href="/settings/data">Go to Your data</Link>.
          </P>
        </>
      ),
    },
    {
      id: "security",
      title: "Security",
      body: (
        <P>
          Passwords are stored only as secure hashes; traffic is encrypted in transit; access is checked on every request; and code you submit runs in an isolated runner, never on
          our app servers. No system is perfectly secure, so please use a strong, unique password.
        </P>
      ),
    },
    {
      id: "children",
      title: "Students under 18",
      body: <P>{wordmark} is meant for college students. If you are under 18, use it only with the permission of a parent or guardian.</P>,
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: <P>We&apos;ll update this page when our practices change and show the new date at the top. For important changes we&apos;ll also show a notice in the app.</P>,
    },
    {
      id: "contact",
      title: "Contact",
      body: (
        <P>
          {contact ? (
            <>
              Privacy questions or requests: <a href={`mailto:${contact}`}>{contact}</a>.
            </>
          ) : (
            <>
              For data requests, signed-in users can use <Link href="/settings/data">Settings › Your data</Link>. A public contact address for privacy questions will be listed here.
            </>
          )}
        </P>
      ),
    },
  ];
  return (
    <>
      <LegalPage
        wordmark={wordmark}
        current="privacy"
        kicker="Legal"
        title="Privacy Policy"
        lead={`What ${wordmark} collects, why, who can see it, and how you stay in control.`}
        updated="1 December 2026"
        sections={sections}
      />
      <JsonLd data={pageGraph({ ...SEO, brand: wordmark, dateModified: "2026-12-01" })} />
    </>
  );
}
