import { defineConfig, devices } from "@playwright/test";
import process from "node:process";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "angkor-olive-royale.spec.js",
  timeout: 60000,
  use: {
    baseURL: process.env.OLIVE_QA_ORIGIN || "http://127.0.0.1:5193",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["iPhone 13 Pro Max"] } },
  ],
});
