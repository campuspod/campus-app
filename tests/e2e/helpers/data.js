// Test-only record builders that go through the real API (no direct DB writes from specs).
import { expect } from "@playwright/test";
import { uid } from "./env.js";

export function profileValues(over = {}) {
  return { name: "E2E Student", program: "Computer Science", gradYear: "2027", city: "Test City", about: "", github: "", linkedin: "", skills: ["JavaScript", "React"], achievements: [], projects: [], certificates: [], ...over };
}

/** Completes the caller's profile (teams and some flows require it). */
export async function completeProfile(client, over = {}) {
  const r = await client.post("/api/profile", { values: profileValues(over) });
  expect(r.status, JSON.stringify(r.json)).toBe(200);
  return r.json;
}

export function teamValues(over = {}) {
  return {
    name: uid("Team"),
    type: "side_project",
    summary: "A test-only team created by the E2E suite.",
    about: "",
    workMode: "remote",
    commitment: "5 hrs/week",
    status: "recruiting",
    roles: [{ title: "Frontend developer", skills: ["React"], openings: 2, contribution: "" }],
    ...over,
  };
}

export function eventValues(over = {}) {
  const day = 86_400_000;
  const start = new Date(Date.now() + 7 * day);
  return {
    title: uid("Event"),
    summary: "A test-only event created by the E2E suite.",
    description: "",
    category: "technology",
    mode: "online",
    location: "Online",
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + 2 * 3_600_000).toISOString(),
    registrationClosesAt: new Date(start.getTime() - day).toISOString(),
    capacity: 1,
    joinLink: "",
    ...over,
  };
}

export function opportunityValues(over = {}) {
  const now = Date.now();
  return {
    title: uid("Opportunity"),
    organization: "E2E Test Org",
    type: "internship",
    workMode: "remote",
    location: "Remote",
    compensation: "",
    eligibility: "",
    description: "Test-only posting created by the E2E suite on an isolated database.",
    applyLink: "https://apply.example.test/role",
    sourceLink: "https://careers.example.test/role",
    audience: "all",
    startsAt: new Date(now - 60_000).toISOString(),
    endsAt: new Date(now + 5 * 86_400_000).toISOString(),
    ...over,
  };
}
