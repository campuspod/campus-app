import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { practiceList } from "@/lib/server/dsa";
import { DSA_DIFFICULTIES, DSA_LANGUAGES, DSA_STATUSES } from "@/lib/shared/dsa-options";
import { labelFor } from "@/lib/shared/team-options";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import styles from "@/components/dsa/dsa.module.scss";
import { PageHero } from "@/components/app/PageHero";

export const metadata = { title: "Company DSA practice" };

function qs(params) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `/dsa?${s}` : "/dsa";
}

function StatusCell({ status }) {
  const icon = status === "solved" ? "check" : status === "in_progress" ? "clock" : "doc";
  return (
    <span className={styles.status} data-status={status}>
      <Icon name={icon} size={18} /> {labelFor(DSA_STATUSES, status)}
    </span>
  );
}

export default async function DsaPage({ searchParams }) {
  const user = await requireUser("/dsa");
  const sp = await searchParams;
  const pick = (v, list) => (list.some((o) => o.value === v) ? v : "");
  const filters = {
    company: typeof sp?.company === "string" ? sp.company.slice(0, 40) : "",
    topic: typeof sp?.topic === "string" ? sp.topic.slice(0, 40) : "",
    difficulty: pick(sp?.difficulty, DSA_DIFFICULTIES),
    status: pick(sp?.status, DSA_STATUSES),
  };
  let status = "ok";
  let data = null;
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      data = await practiceList(getDb(), user.id, filters);
    } catch {
      status = "error";
    }
  }
  const selected = data ? data.rows.find((r) => r.id === sp?.p) || data.rows.find((r) => r.status === "in_progress") || data.rows[0] : null;
  const filtered = Boolean(filters.topic || filters.difficulty || filters.status);
  // Company dropdown: every reported company, busiest first (counts from the published set).
  const companies = data ? (data.topTracks.length ? data.topTracks : data.tracks.map((name) => ({ name }))) : [];

  return (
    <main id="main" className={styles.page} data-themed="true">
      <div className={styles.mainCol}>
        <PageHero art="dsa" label="Company DSA" title="Practise what top companies ask." lead="Company-tagged problems with your own solved status — pick a company, a topic or a difficulty." />
        {status !== "ok" ? <StatePanel variant={status} /> : null}

        {data ? (
          <>
            <form className={styles.filters} action="/dsa">
              {companies.length ? (
                <div className="field">
                  <label className="label" htmlFor="f-company">Company</label>
                  <select id="f-company" name="company" className="input" defaultValue={companies.find((c) => c.name.toLowerCase() === filters.company.toLowerCase())?.name ?? ""}>
                    <option value="">All companies</option>
                    {companies.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                        {c.count ? ` (${c.count})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="field">
                <label className="label" htmlFor="f-topic">Topic</label>
                <select id="f-topic" name="topic" className="input" defaultValue={filters.topic}>
                  <option value="">All topics</option>
                  {data.topics.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="f-diff">Difficulty</label>
                <select id="f-diff" name="difficulty" className="input" defaultValue={filters.difficulty}>
                  <option value="">All difficulties</option>
                  {DSA_DIFFICULTIES.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="f-status">Status</label>
                <select id="f-status" name="status" className="input" defaultValue={filters.status}>
                  <option value="">All statuses</option>
                  {DSA_STATUSES.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-outline">Apply</button>
            </form>

            {data.rows.length ? (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Exercise</th>
                    <th scope="col">Topic</th>
                    <th scope="col">Difficulty</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r, i) => (
                    <tr key={r.id} aria-current={r.id === selected?.id ? "true" : undefined}>
                      <td>{i + 1}</td>
                      <td>
                        <Link href={qs({ ...filters, p: r.id })} className={styles.exLink} scroll={false}>
                          {r.title}
                        </Link>
                      </td>
                      <td>
                        <span className={styles.topic}>{r.topic}</span>
                      </td>
                      <td>
                        <span className={styles.diff} data-diff={r.difficulty}>
                          {labelFor(DSA_DIFFICULTIES, r.difficulty)}
                        </span>
                      </td>
                      <td>
                        <StatusCell status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : filtered || filters.company ? (
              <StatePanel variant="no-match" body="No problems match these filters." action={{ href: "/dsa", label: "Clear filters" }} />
            ) : (
              <StatePanel variant="empty" title="No problems yet" body="Practice problems appear here once admins publish them." />
            )}
          </>
        ) : null}
      </div>

      {selected ? (
        <aside className={styles.preview} aria-labelledby="preview-title">
          <h2 id="preview-title" className={styles.previewTitle}>
            {selected.title}
          </h2>
          <p className={styles.tags}>
            <span className={styles.topic}>{selected.topic}</span>
            <span className={styles.diff} data-diff={selected.difficulty}>
              {labelFor(DSA_DIFFICULTIES, selected.difficulty)}
            </span>
          </p>
          <h3 className={styles.h3}>Problem</h3>
          <p className={styles.clamp}>{selected.statement}</p>
          {selected.examples[0] ? (
            <>
              <h3 className={styles.h3}>Example</h3>
              <dl className={styles.example}>
                <dt>Input:</dt>
                <dd>
                  <code>{selected.examples[0].input}</code>
                </dd>
                <dt>Output:</dt>
                <dd>
                  <code>{selected.examples[0].output}</code>
                </dd>
              </dl>
              {selected.examples[0].explanation ? (
                <p>
                  <strong>Explanation:</strong> {selected.examples[0].explanation}
                </p>
              ) : null}
            </>
          ) : null}
          {selected.companies.length ? <p className={styles.muted}>Reported in interviews at: {selected.companies.join(", ")}</p> : null}
          <p className={styles.muted}>Languages: {selected.languages.map((l) => labelFor(DSA_LANGUAGES, l)).join(", ")}</p>
          <Link href={`/dsa/${selected.id}`} className={`btn btn-primary btn-block ${styles.solveBtn}`}>
            <Icon name="code" size={22} /> {selected.status === "new" ? "Start solving" : selected.status === "solved" ? "Open solution" : "Continue solving"} <Icon name="arrow" size={20} />
          </Link>
        </aside>
      ) : null}
    </main>
  );
}
