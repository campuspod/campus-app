import { requireAdmin } from "@/lib/server/admin";
import { isReady } from "@/lib/server/readiness";
import { DsaForm } from "@/components/dsa/DsaForm";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "../../admin.module.scss";

export const metadata = { title: "Add DSA problem" };

export default async function NewDsaPage() {
  await requireAdmin("/admin/dsa/new");
  return (
    <>
      <h1 className={styles.pageTitle}>Add DSA problem</h1>
      <p className={styles.lead}>Saved as a draft. Hidden tests stay on the server; students only see sample tests and their pass count.</p>
      {isReady("database") ? <DsaForm /> : <StatePanel variant="unconfigured" />}
    </>
  );
}
