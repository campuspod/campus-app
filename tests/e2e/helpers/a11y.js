// axe-core via @axe-core/playwright (real layout, so colour contrast is included).
import AxeBuilder from "@axe-core/playwright";

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export async function axeScan(page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")), detail: v.nodes.slice(0, 3).map((n) => n.any?.[0]?.message || n.failureSummary || "").map((m) => m.slice(0, 200)) }));
}
