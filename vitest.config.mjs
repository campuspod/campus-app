import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve("src"),
      // `server-only` throws outside React Server Components; tests import server modules directly.
      "server-only": path.resolve("tests/server-only-stub.js"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    testTimeout: 30000,
    hookTimeout: 120000,
  },
});
