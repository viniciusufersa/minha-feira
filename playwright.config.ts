import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 30000,
  globalSetup: "./tests/server.ts",
  use: {
    baseURL: "http://127.0.0.1:3423",
    channel: "chrome",
    viewport: { width: 390, height: 844 },
  },
});
