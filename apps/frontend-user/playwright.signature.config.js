import { defineConfig } from '@playwright/test';
import process from 'node:process';

export default defineConfig({
  testDir:'./tests/e2e',testMatch:(process.env.SIGNATURE_SPEC || 'signature.spec.js').split(','),workers:1,retries:0,reporter:'list',
  webServer:process.env.SIGNATURE_URL ? undefined : {
    command:'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4177 --strictPort',
    url:'http://127.0.0.1:4177',reuseExistingServer:true,
  },
  use:{baseURL:process.env.SIGNATURE_URL || 'http://127.0.0.1:4177',reducedMotion:'reduce',timezoneId:'Asia/Phnom_Penh',trace:'retain-on-failure'},
});
