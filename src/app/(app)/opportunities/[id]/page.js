import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getOpportunity } from "@/lib/server/opportunities";
import { getApplication, getDetails } from "@/lib/server/applications";
import { skillOverview } from "@/lib/server/mastery";
import { ELIGIBILITY_LABELS, evaluateEligibility } from "@/lib/shared/eligibility";
import { STATUS_LABELS } from "@/lib/shared/mastery";
import { skillByKey, skillsInText } from "@/lib/shared/skills";
import { ApplicationTracker } from "@/components/opportunities/ApplicationTracker";
import { OPPORTUNITY_MODES, OPPORTUNITY_TYPES } from "@/lib/shared/opportunity-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import h from "@/components/hackathons/hackathons.module.scss";
import ev from "@/components/events/events.module.scss";
import styles from "@/components/opportunities/opportunities.module.scss";

export const metadata = { title: "Opportunity" };

const EXTERNAL = { target: "_blank", rel: "noopener noreferrer nofollow" };

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default async function OpportunityPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/opportunities/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={h.page} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let o;
  let elig;
  let app = null;
  let skills = [];
  try {
    const db = getDb();
    o = await getOpportunity(db, user, id);
    if (o) {
      const [details, application, mastery] = await Promise.all([getDetails(db, user.id), getApplication(db, user.id, id), skillOverview(db, user.id)]);
      elig = evaluateEligibility(o, details);
      app = application;
      const status = new Map(mastery.skills.map((x) => [x.key, x.status]));
      skills = skillsInText([o.title, o.description, o.eligibility || ""].join(" | ")).map((k) => ({ key: k, label: skillByKey(k)?.label || k, status: status.get(k) || "unknown" }));
    }
  } catch {
    return (
      <main id="main" className={h.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!o) notFound();

  return (
    <main id="main" className={h.page} data-themed="true">
      <nav aria-label="Breadcrumb" className={ev.crumbs}>
        <Link href="/opportunities">Opportunities</Link> <span aria-hidden="true">/</span> <span aria-current="page">{o.title}</span>
      </nav>
      <div className={ev.detail}>
        <div className={ev.detailMain}>
          <p className={h.kicker}>{labelFor(OPPORTUNITY_TYPES, o.type)}</p>
          <h1 className={h.myTitle}>{o.title}</h1>
          <p className={ev.summary}>{o.organization}</p>
          {o.closed ? (
            <p className={styles.closedBanner} role="status">
              <strong>Applications closed.</strong> The apply-by date has passed.
            </p>
          ) : null}
          <h2 className={h.sectionTitle}>About the role</h2>
          <p className={h.pre}>{o.description}</p>
          <h2 className={h.sectionTitle}>
            Eligibility <span className={styles.elig} data-status={elig.status}>{ELIGIBILITY_LABELS[elig.status]}</span>
          </h2>
          {elig.checks.length ? (
            <ul className={styles.checks}>
              {elig.checks.map((c) => (
                <li key={c.rule}>
                  <span className={styles.checkMark} data-ok={String(c.ok)}>
                    {c.ok === true ? "Met" : c.ok === false ? "Not met" : "Unknown"}
                  </span>
                  <span>{c.label}</span>
                  <span className={styles.sourceNote}>{c.detail}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.sourceNote}>This posting has no structured criteria. Read the eligibility text and the official source.</p>
          )}
          {o.eligibility ? <p className={h.pre}>{o.eligibility}</p> : null}
          <p className={styles.sourceNote}>
            Based on your self-reported details (<Link href="/opportunities#your-details">edit</Link>) and the rules stated in the posting. Guidance only: always check the official source.
          </p>
          {skills.length ? (
            <>
              <h2 className={h.sectionTitle}>Skills this posting mentions</h2>
              <ul className={styles.skills}>
                {skills.map((k) => (
                  <li key={k.key}>
                    <Link href={`/practice?skill=${k.key}`}>
                      {k.label} · {STATUS_LABELS[k.status]}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className={styles.sourceNote}>Your level comes from My Skills. It helps you choose what to practise; it doesn&apos;t predict hiring.</p>
            </>
          ) : null}
        </div>
        <aside className={h.panel} aria-labelledby="apply-title">
          <h2 id="apply-title" className={h.panelTitle}>
            {o.closed ? "Closed" : "Apply"}
          </h2>
          <ul className={ev.facts}>
            <li>
              <Icon name="building" size={20} /> {o.organization}
            </li>
            <li>
              <Icon name={o.workMode === "remote" ? "laptop" : "pin"} size={20} /> {o.location} · {labelFor(OPPORTUNITY_MODES, o.workMode)}
            </li>
            {o.compensation ? (
              <li>
                <Icon name="briefcase" size={20} /> {o.compensation}
              </li>
            ) : null}
            <li>
              <Icon name="clock" size={20} /> Apply by {formatDateTime(o.endsAt)}
            </li>
          </ul>
          <div className={styles.actions}>
            {!o.closed ? (
              <a href={o.applyLink} className="btn btn-accent btn-block" {...EXTERNAL}>
                Apply on {hostOf(o.applyLink)} <Icon name="external" size={16} />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : null}
            <a href={o.sourceLink} className="btn btn-outline btn-block" {...EXTERNAL}>
              Official source <Icon name="external" size={16} />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
            <p className={styles.sourceNote}>You apply on the organisation&apos;s own site. Campus Pod doesn&apos;t collect applications.</p>
          </div>
          <ApplicationTracker opportunityId={o.id} initial={app} canVerify={Boolean(user.collegeId)} />
        </aside>
      </div>
    </main>
  );
}
