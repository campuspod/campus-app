import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/server/admin";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getFeatureFlags } from "@/lib/server/features";
import { FEATURES } from "@/lib/shared/features";
import { StatePanel } from "@/components/ui/StatePanel";
import { FeatureToggles } from "@/components/admin/FeatureToggles";
import styles from "../admin.module.scss";

export const metadata = { title: "Feature flags" };

/** F21: turn student sections off and on without a deploy. */
export default async function FeaturesPage() {
  await requireAdmin("/admin/features");
  let status = "ok";
  let state = null;
  let people = {};
  if (!isReady("database")) status = "unconfigured";
  else {
    try {
      const db = getDb();
      state = await getFeatureFlags(db);
      const ids = [...new Set(Object.values(state.changes).map((c) => c.by).filter((id) => id && ObjectId.isValid(id)))];
      if (ids.length) {
        const users = await db.collection("user").find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1, email: 1 } }).toArray();
        people = Object.fromEntries(users.map((u) => [String(u._id), u.name || u.email]));
      }
    } catch {
      status = "error";
    }
  }
  return (
    <>
      <h1 className={styles.pageTitle}>Feature flags</h1>
      <p className={styles.lead}>
        Turn a student section off to hide it from the sidebar and pause its actions. Nothing is deleted: turning it back on restores everything. Admin, organizer, judge and faculty areas aren&apos;t affected. Every change is recorded in the audit log.
      </p>
      {status !== "ok" ? (
        <StatePanel variant={status} />
      ) : (
        <FeatureToggles
          features={FEATURES.map(({ key, label, pages }) => ({ key, label, pages }))}
          flags={state.flags}
          version={state.version}
          changes={state.changes}
          people={people}
        />
      )}
    </>
  );
}
