import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "creative-studio-live.spec.js",
  workers: 1,
  timeout: 90000,
  reporter: "list",
  use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, baseURL: "http://127.0.0.1:5193",
    actionTimeout: 8000, trace: "retain-on-failure" },
});
