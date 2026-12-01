import { FeatureGate } from "@/components/app/FeatureGate";

/** F21: the "dsa" feature flag can turn this section off. */
export default function Layout({ children }) {
  return <FeatureGate feature="dsa">{children}</FeatureGate>;
}
