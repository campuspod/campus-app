import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import {
  collegeNameFor,
  collegeStandings,
  DSA_POINTS,
  publishedPeriods,
  QUIZ_POINTS_PER_CORRECT,
  rankingPlatformStats,
  studentStandings,
} from "@/lib/server/rankings";
import { isPeriod, periodLabel, periodOf } from "@/lib/shared/periods";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { RankingFilters } from "@/components/rankings/RankingFilters";
import { RankingsBannerArt } from "@/components/rankings/RankingsBannerArt";
import styles from "@/components/rankings/rankings-view.module.scss";

export const metadata = { title: "Rankings" };

const NUMBER_FMT = new Intl.NumberFormat("en-IN");

function fmtNum(n) {
  return NUMBER_FMT.format(Number(n) || 0);
}

function href(params) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `/rankings?${s}` : "/rankings";
}

function formatMeta(row) {
  const parts = [];
  if (row.program) parts.push(row.program);
  if (row.gradYear) parts.push(`Class of ${row.gradYear}`);
  return parts.join(" · ");
}

function RankBadge({ rank }) {
  return (
    <span className={styles.rank} data-rank={rank <= 3 ? rank : undefined}>
      {rank}
    </span>
  );
}

export default async function RankingsPage({ searchParams }) {
  const user = await requireUser("/rankings");
  const sp = await searchParams;
  const tab = sp?.tab === "colleges" ? "colleges" : "students";
  const current = periodOf();
  const period = isPeriod(sp?.period) && sp.period <= current ? sp.period : current;
  const scope = !user.collegeId ? "india" : sp?.scope === "india" ? "india" : sp?.scope === "region" ? "region" : "college";
  const showAll = sp?.all === "1";

  let status = "ok";
  let data = null;
  let periods = [current];
  let collegeName = null;
  let stats = { students: 0, colleges: 0, levels: 3 };

  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      const [published, standings, resolvedCollegeName, platformStats] = await Promise.all([
        publishedPeriods(db),
        tab === "students" ? studentStandings(db, user, { period, scope }) : collegeStandings(db, { period }),
        collegeNameFor(db, user.collegeId),
        rankingPlatformStats(db),
      ]);
      periods = [current, ...published.filter((p) => p !== current)];
      data = standings;
      collegeName = resolvedCollegeName;
      stats = platformStats;
    } catch {
      status = "error";
    }
  }

  const periodLabels = Object.fromEntries(periods.map((p) => [p, p === current ? "This Month (Live)" : periodLabel(p)]));
  const heading =
    tab === "colleges"
      ? "College Standings"
      : scope === "college" && collegeName
        ? `${collegeName} Student Rankings`
        : scope === "region" && data?.region
          ? `${data.region} Student Rankings`
          : "India Student Rankings";

  const scopeLabel =
    tab === "colleges"
      ? "India"
      : scope === "college" && collegeName
        ? collegeName
        : scope === "region" && data?.region
          ? data.region
          : "India";

  const visibleRows = data ? (showAll ? data.rows : data.rows.slice(0, 10)) : [];
  const totalCount = data ? data.total ?? data.rows.length : 0;
  const meOutside = Boolean(
    data?.me && !visibleRows.some((r) => (tab === "colleges" ? r.collegeId === data.me.collegeId : r.userId === data.me.userId)),
  );

  return (
    <main id="main" className={styles.page} data-themed="true">
      <section className={styles.heroRow} aria-label="Rankings overview">
        <div className={styles.heroIntro}>
          <h1 className={styles.title}>Rankings</h1>
          <p className={styles.subtitle}>Track your performance, compare with peers, and showcase your skills.</p>
        </div>

        <div className={styles.heroBanner}>
          <div className={styles.heroCopy}>
            <p className={styles.heroEyebrow}>Climb the leaderboard</p>
            <h2 className={styles.heroTitle}>
              Compete. Learn. Get <span className={styles.heroAccent}>Recognized.</span>
            </h2>
          </div>
          <RankingsBannerArt />
        </div>
      </section>

      <div className={styles.controlsBar}>
        <nav className={styles.tabs} aria-label="Ranking type">
          <Link
            href={href({ period: period !== current ? period : "", scope: sp?.scope })}
            className={styles.tab}
            aria-current={tab === "students" ? "page" : undefined}
          >
            <Icon name="cap" size={16} />
            Students
          </Link>
          <Link
            href={href({ tab: "colleges", period: period !== current ? period : "" })}
            className={styles.tab}
            aria-current={tab === "colleges" ? "page" : undefined}
          >
            <Icon name="bank" size={16} />
            Colleges
          </Link>
        </nav>

        <RankingFilters
          tab={tab}
          period={period}
          currentPeriod={current}
          periods={periods}
          periodLabels={periodLabels}
          scope={scope}
          hasCollege={Boolean(user.collegeId)}
          showAll={showAll}
          quizPoints={QUIZ_POINTS_PER_CORRECT}
          dsaPoints={DSA_POINTS}
        />
      </div>

      {status !== "ok" ? <StatePanel variant={status} /> : null}

      <div className={styles.mainGrid}>
        {data ? (
          <section className={styles.card} aria-labelledby="table-title">
            <div className={styles.cardHead}>
              <span className={styles.iconBadge}>
                <Icon name={tab === "colleges" ? "bank" : "trophy"} size={19} />
              </span>
              <div>
                <h2 id="table-title" className={styles.cardTitle}>
                  {heading}
                </h2>
                <p className={styles.cardSub}>
                  {data.live
                    ? `Live standings for ${periodLabel(period)}. Final results are published after the month ends.`
                    : data.published
                      ? `Official published standings for ${periodLabel(period)}.`
                      : `Standings for ${periodLabel(period)}.`}
                </p>
              </div>
            </div>

            {scope === "region" && !data.region ? (
              <p className={styles.notice}>Your college has no region assigned yet, so these show India-wide standings.</p>
            ) : null}

            {!data.live && !data.published ? (
              <StatePanel variant="empty" title="Not published" body={`Standings for ${periodLabel(period)} haven't been published yet.`} />
            ) : visibleRows.length ? (
              <>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th scope="col" className={styles.rankCol}>
                          #
                        </th>
                        <th scope="col">{tab === "colleges" ? "College" : "Student"}</th>
                        <th scope="col">{tab === "colleges" ? "Students" : "College"}</th>
                        <th scope="col">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.map((r) =>
                        tab === "students" ? (
                          <tr key={r.userId} data-me={r.userId === String(user.id) || undefined}>
                            <td>
                              <RankBadge rank={r.rank} />
                            </td>
                            <td>
                              <div className={styles.who}>
                                <Avatar name={r.name} image={r.image} size={34} />
                                <div className={styles.whoText}>
                                  <div className={styles.whoNameRow}>
                                    <Link href={`/profile/${r.userId}`} className={styles.nameLink}>
                                      {r.name}
                                    </Link>
                                    {r.userId === String(user.id) ? <span className={styles.youTag}>You</span> : null}
                                  </div>
                                  {formatMeta(r) ? <span className={styles.whoSub}>{formatMeta(r)}</span> : null}
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className={styles.collegeCell}>
                                <span className={styles.collegeChip} aria-hidden="true">
                                  <Icon name="bank" size={13} />
                                </span>
                                <div className={styles.whoText}>
                                  <span className={styles.collegeName}>{r.collegeName}</span>
                                  {r.collegeCity ? <span className={styles.collegeCity}>{r.collegeCity}</span> : null}
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className={styles.pointsWrap}>
                                <span className={styles.pointsVal} data-top={r.rank === 1 ? "true" : undefined}>
                                  {fmtNum(r.points)} <span className={styles.pointsUnit}>pts</span>
                                </span>
                                <span className={styles.pointsSplit}>
                                  Q {r.quiz} · DSA {r.dsa}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          <tr key={r.collegeId} data-me={r.collegeId === String(user.collegeId) || undefined}>
                            <td>
                              <RankBadge rank={r.rank} />
                            </td>
                            <td>
                              <div className={styles.collegeCell}>
                                <span className={styles.collegeChip} aria-hidden="true">
                                  <Icon name="bank" size={14} />
                                </span>
                                <div className={styles.whoNameRow}>
                                  <span className={styles.collegeName}>{r.name}</span>
                                  {r.collegeId === String(user.collegeId) ? <span className={styles.youTag}>Yours</span> : null}
                                </div>
                              </div>
                            </td>
                            <td>
                              {fmtNum(r.students)} {r.students === 1 ? "student" : "students"}
                            </td>
                            <td>
                              <span className={styles.pointsVal} data-top={r.rank === 1 ? "true" : undefined}>
                                {fmtNum(r.points)} <span className={styles.pointsUnit}>pts</span>
                              </span>
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>

                <div className={styles.boardFoot}>
                  <span>
                    Showing {visibleRows.length === totalCount ? `all ${totalCount}` : `top ${visibleRows.length} of ${totalCount}`}{" "}
                    {tab === "colleges" ? "colleges" : "students"} in {scopeLabel}
                  </span>

                  <div className={styles.footRight}>
                    {meOutside ? (
                      <span className={styles.mySummary}>
                        Your rank: #{data.me.rank} · {fmtNum(data.me.points)} pts
                      </span>
                    ) : null}
                    {data.rows.length > 10 ? (
                      <Link
                        href={href({
                          tab: tab === "colleges" ? "colleges" : "",
                          period: period !== current ? period : "",
                          scope: sp?.scope,
                          all: showAll ? "" : "1",
                        })}
                        className={styles.footLink}
                      >
                        {showAll ? "Show top 10" : "View full leaderboard"} <Icon name="arrow" size={14} />
                      </Link>
                    ) : (
                      <Link href="/rewards" className={styles.footLink}>
                        Monthly rewards <Icon name="arrow" size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <StatePanel
                variant="empty"
                title="No points yet"
                body="Points appear once students complete quizzes or solve DSA problems this month."
                action={{ href: "/practice", label: "Practice to earn points" }}
              />
            )}
          </section>
        ) : null}

        <aside className={styles.sideRail} aria-label="Ranking highlights and rules">
          <section className={styles.statsCard} aria-label="Platform metrics">
            <div className={styles.statItem}>
              <span className={styles.statIcon}>
                <Icon name="people" size={18} />
              </span>
              <p className={styles.statNum}>{fmtNum(stats.students)}</p>
              <p className={styles.statLabel}>Active Students</p>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statIcon}>
                <Icon name="bank" size={18} />
              </span>
              <p className={styles.statNum}>{fmtNum(stats.colleges)}</p>
              <p className={styles.statLabel}>Colleges</p>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statIcon}>
                <Icon name="bars" size={18} />
              </span>
              <p className={styles.statNum}>{stats.levels}</p>
              <p className={styles.statLabel}>Ranking Levels</p>
              <p className={styles.statSub}>College · Regional · India</p>
            </div>
          </section>

          <section className={styles.crossCard} aria-labelledby="cross-cta-title">
            <div className={styles.crossLeft}>
              <span className={styles.iconBadge}>
                <Icon name={tab === "students" ? "bank" : "trophy"} size={18} />
              </span>
              <div>
                <h2 id="cross-cta-title" className={styles.cardTitle}>
                  {tab === "students" ? "College Standings" : "Student Rankings"}
                </h2>
                <p className={styles.cardSub}>
                  {tab === "students" ? "Compare participating colleges across India." : "Compare individual student scores across peers."}
                </p>
              </div>
            </div>

            <Link
              href={href({
                tab: tab === "students" ? "colleges" : "",
                period: period !== current ? period : "",
                scope: tab === "colleges" ? sp?.scope : "",
              })}
              className={styles.crossBtn}
            >
              {tab === "students" ? "View college rankings" : "View student rankings"} <Icon name="arrow" size={15} />
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
