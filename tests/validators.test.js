import { describe, expect, it } from "vitest";
import { emailDomain, normalizeDomain, normalizeEmail, rules } from "@/lib/shared/validators";

describe("email and domain normalisation", () => {
  it("normalises emails and extracts the exact domain", () => {
    expect(normalizeEmail("  Riya@College.EDU ")).toBe("riya@college.edu");
    expect(emailDomain("riya@cs.college.edu")).toBe("cs.college.edu"); // subdomains are not collapsed
  });

  it("normalises domains from URLs and @-prefixes", () => {
    expect(normalizeDomain("https://www.College.edu/admissions")).toBe("college.edu");
    expect(normalizeDomain("@college.ac.in")).toBe("college.ac.in");
    expect(normalizeDomain("college.edu:443")).toBe("college.edu");
  });
});

describe("field rules", () => {
  it("validates emails", () => {
    expect(rules.email("")).toBeTruthy();
    expect(rules.email("not-an-email")).toBeTruthy();
    expect(rules.email("a@college.edu")).toBeNull();
  });

  it("requires 10–128 character passwords", () => {
    expect(rules.password("short")).toBeTruthy();
    expect(rules.password("x".repeat(10))).toBeNull();
    expect(rules.password("x".repeat(129))).toBeTruthy();
  });

  it("accepts only 6-digit codes", () => {
    expect(rules.code("12345")).toBeTruthy();
    expect(rules.code("12a456")).toBeTruthy();
    expect(rules.code("123456")).toBeNull();
  });

  it("validates college websites and domains", () => {
    expect(rules.website("college.edu")).toBeTruthy();
    expect(rules.website("javascript:alert(1)")).toBeTruthy();
    expect(rules.website("https://www.college.edu")).toBeNull();
    expect(rules.domain("college")).toBeTruthy();
    expect(rules.domain("college.edu")).toBeNull();
  });

  it("treats mobile as optional but checks its shape", () => {
    expect(rules.mobile("")).toBeNull();
    expect(rules.mobile("+91 98765 43210")).toBeNull();
    expect(rules.mobile("call me")).toBeTruthy();
  });
});
