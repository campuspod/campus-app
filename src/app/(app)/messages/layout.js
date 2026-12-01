import { FeatureGate } from "@/components/app/FeatureGate";

/** F21: the "messages" feature flag can turn this section off. */
export default function Layout({ children }) {
  return <FeatureGate feature="messages">{children}</FeatureGate>;
}
