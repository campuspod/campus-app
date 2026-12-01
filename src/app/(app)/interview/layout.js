import { FeatureGate } from "@/components/app/FeatureGate";

/** F21: the "interview" feature flag can turn this section off. */
export default function Layout({ children }) {
  return <FeatureGate feature="interview">{children}</FeatureGate>;
}
