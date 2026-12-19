import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.js';

export default defineConfig({
  ...base,
  testMatch: ['**/v84-worker-updates.spec.js', '**/v8-pwa-audit.spec.js', '**/v61-studio-welcome-qr.spec.js'],
  projects: [
    { name: 'desktop-chromium', use: devices['Desktop Chrome'] },
    { name: 'mobile-chromium', use: devices['Pixel 7'] },
    { name: 'desktop-firefox', use: devices['Desktop Firefox'] },
    { name: 'desktop-webkit', use: devices['Desktop Safari'] },
  ],
});
