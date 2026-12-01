import { requestFlags } from "@/lib/server/features";
import { StatePanel } from "@/components/ui/StatePanel";
import h from "@/components/hackathons/hackathons.module.scss";

/**
 * F21: renders a student section only while its feature flag is on. Turning a
 * section off hides it; no data is changed. Server Component.
 */
export async function FeatureGate({ feature, children }) {
  let flags;
  try {
    flags = await requestFlags();
  } catch {
    return (
      <main id="main" className={h.page} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (flags[feature] !== false) return children;
  return (
    <main id="main" className={h.page} data-themed="true">
      <StatePanel
        variant="empty"
        title="This section is turned off right now"
        body="The Campus Pod team has paused it. Your data is kept and will be back when it's turned on again."
        action={{ href: "/home", label: "Go to Home" }}
      />
    </main>
  );
}
