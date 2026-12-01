import { describe, expect, it } from "vitest";
import { STUDENT_NAV } from "@/lib/shared/nav";

describe("student sidebar", () => {
  it("uses the exact required order", () => {
    expect(STUDENT_NAV.map((i) => i.label)).toEqual([
      "Home Feed",
      "Rankings",
      "Daily Quizzes",
      "Personalized Learning",
      "Question Practice",
      "Hackathons",
      "Explore",
      "Find a Team",
      "Messages",
      "Events",
      "Company DSA",
      "Rewards",
      "Opportunities",
      "My Skills",
      "Revision",
      "Study Plan",
      "Interview Practice",
    ]);
    const idx = (l) => STUDENT_NAV.findIndex((i) => i.label === l);
    expect(idx("Rankings")).toBe(1);
    expect(idx("Daily Quizzes")).toBe(2);
    expect(idx("Explore")).toBe(idx("Find a Team") - 1);
    // F20 appends Opportunities after Rewards; the F15 order is unchanged before it.
    // MVP Kit sections (F23+) are appended after Opportunities, in order.
    expect(idx("Events")).toBe(idx("Rewards") - 2);
    expect(idx("Opportunities")).toBe(idx("Rewards") + 1);
    expect(idx("My Skills")).toBe(idx("Opportunities") + 1);
    expect(new Set(STUDENT_NAV.map((i) => i.href)).size).toBe(STUDENT_NAV.length);
  });
});
