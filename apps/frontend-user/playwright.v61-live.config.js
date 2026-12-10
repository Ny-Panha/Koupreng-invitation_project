import { defineConfig, devices } from '@playwright/test';
import process from 'node:process';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'v61-welcome-live.spec.js',
  workers: 1,
  timeout: 90_000,
  use: { baseURL: process.env.V61_LIVE_BASE_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
});
