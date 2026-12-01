import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { openOpportunities } from "@/lib/server/opportunities";
import { getDetails, myApplications } from "@/lib/server/applications";
import { ELIGIBILITY_LABELS, evaluateEligibility } from "@/lib/shared/eligibility";
import { BRANCHES } from "@/lib/shared/opportunity-options";
import { EligibilityForm } from "@/components/opportunities/EligibilityForm";
import { CLOSING_SOON_DAYS, OPPORTUNITY_MODES, OPPORTUNITY_TYPES, daysLeft } from "@/lib/shared/opportunity-options";
import { labelFor } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { PageHero } from "@/components/app/PageHero";
import h from "@/components/hackathons/hackathons.module.scss";
import ev from "@/components/events/events.module.scss";
import styles from "@/components/opportunities/opportunities.module.scss";

export const metadata = { title: "Opportunities" };

const pick = (v, list) => (list.some((o) => o.value === v) ? v : "");

function OpportunityCard({ o, now, details }) {
  const elig = evaluateEligibility(o, details);
  const left = daysLeft(o.endsAt, now);
  return (
    <li className={`${ev.card} ${styles.card}`}>
      <div className={ev.cardBody}>
        <div className={styles.chips}>
          <span className={styles.chip}>{labelFor(OPPORTUNITY_TYPES, o.type)}</span>
          {left < CLOSING_SOON_DAYS ? <span className={styles.soon}>Closing soon</span> : null}
          <span className={styles.elig} data-status={elig.status}>
            {ELIGIBILITY_LABELS[elig.status]}
          </span>
        </div>
        <h3 className={ev.cardTitle}>{o.title}</h3>
        <p className={styles.org}>{o.organization}</p>
        <p className={ev.cardMeta}>
          <Icon name={o.workMode === "remote" ? "laptop" : "pin"} size={18} /> {o.location} · {labelFor(OPPORTUNITY_MODES, o.workMode)}
        </p>
        {o.compensation ? (
          <p className={ev.cardMeta}>
            <Icon name="briefcase" size={18} /> {o.compensation}
          </p>
        ) : null}
        <p className={ev.cardMeta}>
          <Icon name="clock" size={18} /> Apply by {formatDateTime(o.endsAt)}
        </p>
        <Link href={`/opportunities/${o.id}`} className={`btn btn-accent btn-block ${ev.cardCta}`}>
          View details
        </Link>
      </div>
    </li>
  );
}

export default async function OpportunitiesPage({ searchParams }) {
  const user = await requireUser("/opportunities");
  const sp = await searchParams;
  const filters = {
    q: typeof sp?.q === "string" ? sp.q.slice(0, 60) : "",
    type: pick(sp?.type, OPPORTUNITY_TYPES),
    mode: pick(sp?.mode, OPPORTUNITY_MODES),
  };
  const filtered = Boolean(filters.q || filters.type || filters.mode);
  const now = new Date();
  let status = "ok";
  let list = [];
  let details = {};
  let applications = [];
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      [list, details, applications] = await Promise.all([openOpportunities(db, user, filters, now), getDetails(db, user.id), myApplications(db, user, now)]);
    } catch {
      status = "error";
    }
  }

  return (
    <main id="main" className={h.page} data-themed="true">
      <PageHero
        art="opportunities"
        label="Opportunities"
        title="Internships, jobs and programs worth applying to."
        lead="Every posting links to its official source. You apply on the organisation's own site."
      />

      <form className={ev.filters} action="/opportunities" role="search">
        <span className={h.searchBox}>
          <label htmlFor="oq" className="visually-hidden">
            Search opportunities
          </label>
          <Icon name="search" size={20} />
          <input id="oq" name="q" type="search" className="input" defaultValue={filters.q} placeholder="Search by role or organisation" maxLength={60} />
        </span>
        {[
          ["type", "Type", OPPORTUNITY_TYPES],
          ["mode", "Work mode", OPPORTUNITY_MODES],
        ].map(([name, label, options]) => (
          <span key={name}>
            <label htmlFor={`o-${name}`} className="visually-hidden">
              {label}
            </label>
            <select id={`o-${name}`} name={name} className="input" defaultValue={filters[name]}>
              <option value="">{label}</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
        ))}
        <button type="submit" className="btn btn-outline">
          Apply
        </button>
      </form>

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      {status === "ok" ? (
        <section aria-labelledby="open-opportunities">
          <h2 id="open-opportunities" className={h.sectionTitle}>
            Open now
          </h2>
          {list.length ? (
            <>
              <p className={styles.count}>
                {list.length} open {list.length === 1 ? "posting" : "postings"}, closing soonest first.
              </p>
              <ul className={ev.grid}>
                {list.map((o) => (
                  <OpportunityCard key={o.id} o={o} now={now} details={details} />
                ))}
              </ul>
            </>
          ) : filtered ? (
            <StatePanel variant="no-match" body="No open opportunities match these filters." action={{ href: "/opportunities", label: "Clear filters" }} />
          ) : (
            <StatePanel variant="empty" title="No open opportunities yet" body="Verified internships, jobs and programs appear here when the Campus Pod team publishes them." />
          )}
        </section>
      ) : null}

      {status === "ok" && applications.length ? (
        <section className={styles.block} aria-labelledby="my-applications">
          <h2 id="my-applications" className={styles.blockTitle}>
            My applications
          </h2>
          <ul className={styles.apps}>
            {applications.map((a) => (
              <li key={a.opportunityId} className={styles.appRow}>
                <span>
                  <Link href={`/opportunities/${a.opportunityId}`}>{a.title}</Link> · {a.organization}
                </span>
                <span>
                  {a.stageLabel} · <span className={styles.selfReported}>{a.verified ? "Verified" : "Self-reported"}</span> · updated {formatDateTime(a.updatedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "ok" ? (
        <section className={styles.block} aria-labelledby="your-details-title" id="your-details">
          <details>
            <summary className={styles.blockTitle} id="your-details-title">
              Your eligibility details
            </summary>
            <EligibilityForm initial={details} branches={BRANCHES} />
          </details>
        </section>
      ) : null}
    </main>
  );
}
