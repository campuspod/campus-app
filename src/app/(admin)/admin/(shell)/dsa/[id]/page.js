import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getProblemForEdit } from "@/lib/server/dsa";
import { DSA_DIFFICULTIES } from "@/lib/shared/dsa-options";
import { labelFor } from "@/lib/shared/team-options";
import { StatePanel } from "@/components/ui/StatePanel";
import { DsaForm } from "@/components/dsa/DsaForm";
import { DsaStatusActions } from "@/components/dsa/DsaStatusActions";
import o from "@/components/hackathons/organizer.module.scss";
import d from "@/components/dsa/dsa.module.scss";
import styles from "../../admin.module.scss";

export const metadata = { title: "DSA problem" };
const STATUS = { draft: "Draft", published: "Published", archived: "Archived" };

export default async function AdminDsaPage({ params }) {
  const { id } = await params;
  await requireAdmin(`/admin/dsa/${id}`);
  if (!isReady("database")) return <StatePanel variant="unconfigured" />;
  let p;
  try {
    p = await getProblemForEdit(getDb(), id);
  } catch {
    notFound();
  }
  if (!p) notFound();
  const v = p.values;
  return (
    <>
      <div className={o.head}>
        <h1 className={styles.pageTitle}>{v.title}</h1>
        <span className={o.statusPill} data-status={p.status}>
          {STATUS[p.status]}
        </span>
      </div>
      <div className={o.statusBar}>
        <p className={o.muted}>
          {v.topic} · {labelFor(DSA_DIFFICULTIES, v.difficulty)} · {v.languages.join(", ")} · {v.sampleTests.length} sample / {v.hiddenTests.length} hidden tests
        </p>
        <DsaStatusActions problemId={p.id} status={p.status} />
      </div>
      {p.status === "draft" ? (
        <DsaForm initial={v} problemId={p.id} version={p.version} />
      ) : (
        <section className={o.card}>
          <p className={d.statement}>{v.statement}</p>
          {v.constraints ? <pre className={d.pre}>{v.constraints}</pre> : null}
          <p className={o.muted}>Published problems are read-only. Archive it and add a new one to change tests.</p>
        </section>
      )}
    </>
  );
}
