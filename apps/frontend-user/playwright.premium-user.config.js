import { defineConfig } from '@playwright/test';

// Local Frontend User regression checks. No admin server or external CI is started.
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'premium-user-redesign.spec.js',
  workers: 1,
  timeout: 45000,
  retries: 0,
  reporter: 'list',
  outputDir: './test-results/premium-user',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
