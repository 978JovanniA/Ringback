import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: "./tests/global-setup.ts",
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
    testTimeout: 20000,
    env: {
      DATABASE_URL: "file:./test.db",
      DEMO_MODE: "true",
      PUBLIC_BASE_URL: "http://localhost:3000",
      CRON_SECRET: "test-cron",
    },
  },
  resolve: {
    alias: {
      "@": path.join(root, "src"),
    },
  },
});
