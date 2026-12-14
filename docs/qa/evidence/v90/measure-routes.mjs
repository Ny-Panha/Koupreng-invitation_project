import { writeFile } from 'node:fs/promises';
import { chromium, devices } from '../../../../apps/frontend-user/node_modules/playwright/index.mjs';
import { fixtures } from '../../../../apps/frontend-user/tests/e2e/support/studioFixtures.js';
import { installAdminV8Fixtures } from '../../../../apps/frontend-user/tests/e2e/support/adminPwaFixtures.js';

const [label, userOrigin, adminOrigin] = process.argv.slice(2);
if (!['baseline', 'candidate'].includes(label) || !userOrigin || !adminOrigin) throw new Error('Pass label and both preview origins');
const routes = [
  ['user-home', userOrigin + '/app/events', '.event-spotlight h2'],
  ['event-overview', userOrigin + '/app/events/101', '.event-overview h1'],
  ['event-create', userOrigin + '/app/events/new', '.event-create h1'],
  ['admin-dashboard', adminOrigin + '/dashboard', '.admin-dashboard h1'],
];
const browser = await chromium.launch();
const rows = [];

try {
  for (let trial = 0; trial < 5; trial++) {
    const lang = trial % 2 ? 'km' : 'en';
    for (const [name, url, selector] of routes) {
      const context = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      const page = await context.newPage();
      try {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 200_000 });
        if (url.startsWith(adminOrigin)) await installAdminV8Fixtures(page, { lang });
        else await fixtures(page, lang, { event: { eventDate: '2099-12-20' } });
        await page.addInitScript(() => {
          const result = { lcp: 0, shifts: [], tasks: [], events: [] };
          window.routeMeasurements = result;
          for (const [type, read] of [
            ['largest-contentful-paint', entry => { result.lcp = Math.round(entry.startTime); }],
            ['layout-shift', entry => { if (!entry.hadRecentInput) result.shifts.push([entry.startTime, entry.value]); }],
            ['longtask', entry => result.tasks.push(Math.round(entry.duration))],
            ['event', entry => { if (entry.interactionId) result.events.push(entry.duration); }],
          ]) {
            if (PerformanceObserver.supportedEntryTypes.includes(type)) {
              new PerformanceObserver(list => list.getEntries().forEach(read)).observe({ type, buffered: true, durationThreshold: 16 });
            }
          }
        });
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.locator(selector).first().waitFor({ timeout: 18000 });
        const readyMs = await page.evaluate(() => Math.round(performance.now()));
        await page.waitForTimeout(1100);
        const response = await page.evaluate(() => ({
          ...window.routeMeasurements,
          scriptBytesBeforeInteraction: performance.getEntriesByType('resource')
            .filter(item => /\.js(?:\?|$)/.test(item.name)).reduce((bytes, item) => bytes + item.encodedBodySize, 0),
        }));
        let interactionMs = null;
        if (name === 'event-create') {
          const next = page.locator('.event-wizard-step-btn').nth(1);
          await next.evaluate(element => element.addEventListener('pointerdown', () => performance.mark('wizard-step'), { once: true }));
          await next.click();
          await page.locator('#event-title').waitFor();
          interactionMs = await page.evaluate(() => Math.round(performance.now() - performance.getEntriesByName('wizard-step')[0].startTime));
          await page.waitForTimeout(100);
          response.events = await page.evaluate(() => window.routeMeasurements.events);
        }
        rows.push({ name, lang, trial: trial + 1, readyMs, interactionMs, ...response });
      } catch (error) {
        rows.push({ name, lang, trial: trial + 1, error: error.message.split('\n')[0] });
      } finally { await context.close(); }
      console.log(label, name, lang, trial + 1);
    }
  }
} finally {
  await browser.close();
  await writeFile(new URL('./' + label + '-route-timings.json', import.meta.url), JSON.stringify(rows, null, 2) + '\n');
}
