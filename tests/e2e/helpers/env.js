// Loads the per-run test-only fixtures written by tests/e2e-env/start-db.mjs.
import { readFileSync } from "node:fs";
import { STATE_DIR } from "../../e2e-env/config.mjs";

export const ROLES = ["studentA", "studentB", "studentC", "organizer", "admin", "faculty"];
export const statePath = (role) => `${STATE_DIR}/${role}.json`;

let cached;
export function fixtures() {
  if (!cached) cached = JSON.parse(readFileSync(`${STATE_DIR}/fixtures.json`, "utf8"));
  return cached;
}

/** Unique, obviously-test-only label for records created in a run. */
export const uid = (prefix = "e2e") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
