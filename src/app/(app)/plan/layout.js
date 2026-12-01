import { FeatureGate } from "@/components/app/FeatureGate";

/** F21: the "plan" feature flag can turn this section off. */
export default function Layout({ children }) {
  return <FeatureGate feature="plan">{children}</FeatureGate>;
}
