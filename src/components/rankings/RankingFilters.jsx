"use client";

import { useRouter } from "next/navigation";
import { HowPointsModal } from "./HowPointsModal";
import styles from "./rankings-view.module.scss";

function buildUrl({ tab, period, currentPeriod, scope, hasCollege, showAll }) {
  const params = new URLSearchParams();
  if (tab === "colleges") params.set("tab", "colleges");
  if (period && period !== currentPeriod) params.set("period", period);
  if (tab !== "colleges" && hasCollege && scope && scope !== "college") {
    params.set("scope", scope);
  }
  if (showAll) params.set("all", "1");
  const qs = params.toString();
  return qs ? `/rankings?${qs}` : "/rankings";
}

/** Period and scope filter selects synced to /rankings search params, plus the How points work modal button. */
export function RankingFilters({ tab, period, currentPeriod, periods, periodLabels, scope, hasCollege, showAll, quizPoints, dsaPoints }) {
  const router = useRouter();

  function navigate(next) {
    router.push(
      buildUrl({
        tab,
        period: next.period ?? period,
        currentPeriod,
        scope: next.scope ?? scope,
        hasCollege,
        showAll: false,
      }),
    );
  }

  return (
    <div className={styles.filterGroup}>
      <form className={styles.filterGroup} action="/rankings" method="get">
        {tab === "colleges" ? <input type="hidden" name="tab" value="colleges" /> : null}
        {showAll ? <input type="hidden" name="all" value="1" /> : null}

        <label className={styles.selectBox} htmlFor="r-period">
          <span className={styles.selectPrefix}>Period:</span>
          <select
            id="r-period"
            name="period"
            className={styles.selectInput}
            value={period}
            onChange={(e) => navigate({ period: e.target.value })}
          >
            {periods.map((p) => (
              <option key={p} value={p}>
                {periodLabels[p]}
              </option>
            ))}
          </select>
          <svg className={styles.chevron} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </label>

        {tab === "students" ? (
          <label className={styles.selectBox} htmlFor="r-scope">
            <span className={styles.selectPrefix}>Scope:</span>
            {hasCollege ? (
              <select
                id="r-scope"
                name="scope"
                className={styles.selectInput}
                value={scope}
                onChange={(e) => navigate({ scope: e.target.value })}
              >
                <option value="college">My College</option>
                <option value="region">Regional</option>
                <option value="india">India</option>
              </select>
            ) : (
              <select id="r-scope" name="scope" className={styles.selectInput} value="india" disabled>
                <option value="india">India</option>
              </select>
            )}
            <svg className={styles.chevron} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </label>
        ) : null}

        <noscript>
          <button type="submit" className={styles.noscriptBtn}>
            Apply
          </button>
        </noscript>
      </form>

      <HowPointsModal quizPoints={quizPoints} dsaPoints={dsaPoints} />
    </div>
  );
}
