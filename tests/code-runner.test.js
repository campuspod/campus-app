import { describe, expect, it } from "vitest";
import { GET } from "@/app/code-runner/route";
import { normalizeOutput, outputsMatch, LOCAL_LANGUAGES, LOCAL_LIMITS } from "@/lib/shared/runtimes";

describe("Local practice output comparison", () => {
  it("ignores trailing spaces per line, CRLF and trailing blank lines", () => {
    expect(outputsMatch("6  \r\n\n\n", "6\n")).toBe(true);
    expect(outputsMatch("1 2\n3\t\n", "1 2\n3")).toBe(true);
    expect(normalizeOutput(null)).toBe("");
  });
  it("still catches real differences", () => {
    expect(outputsMatch("6\n", "7\n")).toBe(false);
    expect(outputsMatch(" 6", "6")).toBe(false); // leading space matters
    expect(outputsMatch("1\n\n2", "1\n2")).toBe(false); // interior blank line matters
  });
  it("covers exactly Java and Python with bounded limits", () => {
    expect(LOCAL_LANGUAGES).toEqual(["python", "java"]);
    expect(LOCAL_LIMITS.runMs).toBeLessThanOrEqual(15_000);
    expect(LOCAL_LIMITS.outputBytes).toBeLessThanOrEqual(256 * 1024);
  });
});

describe("/code-runner sandbox document", () => {
  const res = GET(new Request("https://campuspod.example/code-runner"));
  const csp = res.headers.get("content-security-policy");

  it("limits network and scripts to the static runtimes on this origin", () => {
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("connect-src https://campuspod.example/runtimes/");
    expect(csp).toMatch(/script-src https:\/\/campuspod\.example\/runtimes\/ blob: /);
    expect(csp).toContain("worker-src blob:");
    expect(csp).not.toMatch(/connect-src[^;]*\*/);
  });
  it("can only be framed by the app and is never indexed or cached", () => {
    expect(csp).toContain("frame-ancestors https://campuspod.example");
    expect(csp).toContain("form-action 'none'");
    expect(res.headers.get("x-robots-tag")).toMatch(/noindex/);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
  it("loads only the runner script", async () => {
    const html = await res.text();
    expect(html).toContain('<script src="https://campuspod.example/runtimes/runner/runner.js"></script>');
    expect(html.match(/<script/g)).toHaveLength(1);
  });
});
