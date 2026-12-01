// next start against the isolated E2E database, with optional services forced off.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { APP_PORT, DIST_DIR, appEnv } from "./config.mjs";

if (!existsSync(`${DIST_DIR}/BUILD_ID`)) {
  console.error(`[e2e-app] No build in ${DIST_DIR}. Run: npm run e2e:build`);
  process.exit(1);
}
const child = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "start", "-p", String(APP_PORT)], {
  stdio: "inherit",
  env: { ...process.env, ...appEnv() },
  shell: process.platform === "win32",
});
const stop = () => child.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", (code) => process.exit(code ?? 0));
