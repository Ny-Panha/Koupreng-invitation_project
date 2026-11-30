import { defineConfig, devices } from '@playwright/test';
import process from 'node:process';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'modernization.spec.js',
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: { baseURL: process.env.MODERNIZATION_URL || 'http://127.0.0.1:4173', trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
