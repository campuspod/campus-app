import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { definition, faqItems, llmsText, pageGraph, pageMetadata } from "@/lib/shared/seo";
import { PUBLIC_ROUTES, SOCIAL_LINKS } from "@/lib/shared/site";

const node = (g, type) => g["@graph"].find((n) => n["@type"] === type);

describe("F36 search and answer visibility", () => {
  beforeEach(() => vi.stubEnv("APP_URL", "https://pod.example/"));
  afterEach(() => vi.unstubAllEnvs());

  it("gives each page its own canonical, share URL, title and image", () => {
    const m = pageMetadata({ path: "/about", title: "About", description: "d", brand: "Pod" });
    expect(m.title).toBe("About");
    expect(m.alternates.canonical).toBe("/about");
    expect(m.openGraph).toMatchObject({ url: "/about", title: "About · Pod", description: "d" });
    expect(m.openGraph.images[0].url).toBe("/opengraph-image");
    expect(m.twitter.title).toBe("About · Pod");
    expect(pageMetadata({ path: "/", title: "Pod: x", description: "d", absoluteTitle: true }).title).toEqual({ absolute: "Pod: x" });
  });

  it("links the organization to the official profiles on every page", () => {
    for (const path of PUBLIC_ROUTES) {
      const g = pageGraph({ path, title: "T", description: "d" });
      expect(node(g, "Organization").sameAs).toEqual(SOCIAL_LINKS.map((s) => s.href));
      expect(node(g, "WebPage").url).toBe(`https://pod.example${path === "/" ? "" : path}`);
      expect(Boolean(node(g, "BreadcrumbList"))).toBe(path !== "/");
    }
  });

  it("builds the FAQ markup from the visible questions and answers", () => {
    const faq = faqItems("Pod");
    const page = node(pageGraph({ path: "/faq", title: "FAQ", description: "d", faq }), "FAQPage");
    expect(page.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(faq.map((f) => [f.q, f.a]));
    expect(faq[0]).toEqual({ q: "What is Pod?", a: definition("Pod") });
  });

  it("lists every public page in llms.txt and the sitemap, with only known dates", async () => {
    const text = llmsText();
    expect(text).not.toContain("undefined");
    for (const p of PUBLIC_ROUTES) expect(text).toContain(`(https://pod.example${p})`);
    const map = await sitemap();
    expect(map.map((e) => e.url)).toContain("https://pod.example/faq");
    expect(map.filter((e) => e.lastModified).map((e) => e.url)).toEqual(["https://pod.example/terms", "https://pod.example/privacy"]);
  });
});
