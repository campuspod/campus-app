// Campus Pod E2E (F22). Runs only against the isolated database started by tests/e2e-env.
import { defineConfig, devices } from "@playwright/test";
import { APP_PORT, BASE_URL, DB_HEALTH_PORT, HTTPS, HTTPS_PORT, MONGODB_URI, STATE_DIR, assertIsolated } from "./tests/e2e-env/config.mjs";

assertIsolated(MONGODB_URI);

const desktop = { viewport: { width: 1280, height: 800 } };

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: /.*\.(spec|setup)\.js$/,
  outputDir: "test-results",
  // Shared isolated DB + per-email login limits: run files serially for deterministic state.
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled" } },
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    ignoreHTTPSErrors: HTTPS, // self-signed test certificate
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    // Same-origin header for API calls made through request contexts (the app's CSRF check).
    extraHTTPHeaders: { origin: BASE_URL },
  },
  webServer: [
    {
      command: "node tests/e2e-env/start-db.mjs",
      url: `http://127.0.0.1:${DB_HEALTH_PORT}/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "pipe",
    },
    {
      command: "node tests/e2e-env/start-app.mjs",
      url: `http://localhost:${APP_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
    },
    ...(HTTPS
      ? [{ command: "node tests/e2e-env/https-proxy.mjs", url: `https://localhost:${HTTPS_PORT}/api/health`, ignoreHTTPSErrors: true, reuseExistingServer: false, timeout: 60_000 }]
      : []),
  ],
  projects: [
    { name: "setup", testMatch: /setup\/.*\.setup\.js$/, use: desktop },
    { name: "chromium", dependencies: ["setup"], testIgnore: /setup\//, use: { ...devices["Desktop Chrome"], ...desktop } },
    { name: "firefox", dependencies: ["setup"], testIgnore: /setup\//, grep: /@smoke/, use: { ...devices["Desktop Firefox"], ...desktop } },
    { name: "webkit", dependencies: ["setup"], testIgnore: /setup\//, grep: /@smoke/, use: { ...devices["Desktop Safari"], ...desktop } },
    { name: "mobile-chrome", dependencies: ["setup"], testIgnore: /setup\//, grep: /@smoke/, use: { ...devices["Pixel 7"] } },
    { name: "mobile-safari", dependencies: ["setup"], testIgnore: /setup\//, grep: /@smoke/, use: { ...devices["iPhone 14"] } },
  ],
  metadata: { appPort: APP_PORT, stateDir: STATE_DIR },
});
