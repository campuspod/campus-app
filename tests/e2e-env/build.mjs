// Production build for E2E into .next-e2e (never the shared .next a running server uses).
import { spawnSync } from "node:child_process";
import { appEnv } from "./config.mjs";

const env = { ...process.env, ...appEnv() };
const run = (args) => spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", args, { stdio: "inherit", env, shell: process.platform === "win32" });
const pre = spawnSync(process.execPath, ["scripts/runtimes.mjs"], { stdio: "inherit", env });
if (pre.status !== 0) process.exit(pre.status ?? 1);
const r = run(["next", "build"]);
process.exit(r.status ?? 1);
