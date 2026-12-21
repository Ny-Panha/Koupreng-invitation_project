import { chromium, expect } from '../../apps/frontend-user/node_modules/@playwright/test/index.mjs';
import { openPhase06Fixture } from '../../apps/frontend-user/tests/e2e/support/phase06Fixtures.js';
import { mkdir, writeFile } from 'node:fs/promises';

process.env.PLAYWRIGHT_ADMIN_URL = 'http://127.0.0.1:5174';
const stage = process.argv[2] || 'after';
const directory = 'docs/qa/evidence/admin-card-top-edges';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const width of stage === 'before' ? [1440] : [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openPhase06Fixture(page, 'admin-packages', { app: 'frontend-admin', lang: 'en' });
    await page.route('**/api/v1/admin/packages', route => route.fulfill({ json: { data: ['BASIC', 'PRO', 'PREMIUM'].map((code, i) => ({
      id: 1101 + i, code, packageName: `Fixture ${code}`, price: [0, 150, 300][i], currency: 'USD', active: true, publicVisible: false, maxInvitations: 1, maxGuests: 40,
    })) } }));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Fixture PREMIUM', exact: true })).toBeVisible();
    const stripeCount = await page.locator('[class*="h-[3px]"]').count();
    if (stage === 'after') expect(stripeCount).toBe(0);
    results.push({ width, packages: 3, stripeCount });
    await page.screenshot({ path: `${directory}/${stage}-packages-${width}.png` });
    const definitions = ['payments', 'subscriptions'].map(code => ({ code, titleEn: `Report ${code}`, titleKm: `Report ${code}`, defaultDateDimension: 'createdAt', dateDimensions: ['createdAt'], filters: [], columns: [], notes: [] }));
    await page.route('**/api/v1/admin/reports/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/definitions')) return route.fulfill({ json: { data: { definitions } } });
      const definition = definitions.find(item => path.endsWith(`/${item.code}`));
      return definition ? route.fulfill({ json: { data: {
        definition, metadata: { snapshotId: 'top-edge-fixture', generatedAt: '2026-12-19T10:00:00Z', filters: {} },
        filteredSummary: { confirmedReceiptsByCurrency: { USD: 0, KHR: 0 }, pendingValueByCurrency: { USD: 0, KHR: 0 }, paidSubscriptions: 0, complimentaryGrants: 0 },
        rows: [], series: [], totalElements: 0, totalPages: 0, page: 0, size: 20,
      } } }) : route.abort();
    });
    for (const code of ['payments', 'subscriptions']) {
      await page.goto(`http://127.0.0.1:5174/reports?report=${code}`);
      await page.locator('.report-kpi').first().waitFor();
      const borders = await page.locator('.report-kpi').evaluateAll(els => els.map(el => {
        const style = getComputedStyle(el);
        return { tone: el.dataset.tone, top: style.borderTopWidth, side: style.borderInlineStartWidth, topColor: style.borderTopColor, sideColor: style.borderInlineStartColor };
      }));
      if (stage === 'after') for (const border of borders) {
        expect(border.top).toBe(border.side);
        expect(border.topColor).toBe(border.sideColor);
      }
      results.push({ width, code, borders });
      await page.screenshot({ path: `${directory}/${stage}-report-${code}-${width}.png` });
    }
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(`${directory}/${stage}-results.json`, JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
