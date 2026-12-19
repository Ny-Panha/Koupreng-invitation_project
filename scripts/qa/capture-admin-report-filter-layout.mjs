import { chromium, expect } from '../../apps/frontend-user/node_modules/@playwright/test/index.mjs';
import { openPhase06Fixture } from '../../apps/frontend-user/tests/e2e/support/phase06Fixtures.js';
import { mkdir, writeFile } from 'node:fs/promises';

process.env.PLAYWRIGHT_ADMIN_URL = 'http://127.0.0.1:5174';
const stage = process.argv[2] || 'after';
const directory = 'docs/qa/evidence/admin-report-filter-layout';
await mkdir(directory, { recursive: true });
const plans = ['Free', 'Basic', 'Pro', 'Premium'].map((packageName, i) => ({ id: 10 + i, code: packageName.toUpperCase(), packageName }));
const definition = { code: 'payments', titleEn: 'Financial transaction ledger', titleKm: 'របាយការណ៍ចំណូល និងការទូទាត់', defaultDateDimension: 'createdAt', dateDimensions: ['createdAt'], filters: ['paymentType', 'paymentStatus', 'provider', 'currency', 'packageId', 'search'], columns: [{ key: 'id', labelEn: 'Record', labelKm: 'កំណត់ត្រា', type: 'TEXT' }], notes: [] };
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
const measure = page => page.locator('.kr-toolbar').evaluate(el => {
  const root = el.getBoundingClientRect();
  const box = selector => { const r = el.querySelector(selector).getBoundingClientRect(); return { x: r.x - root.x, y: r.y - root.y, width: r.width, height: r.height }; };
  return { height: root.height, controls: box('.kr-toolbar-controls'), plan: box('.report-plan-filter select') };
});
try {
  for (const lang of ['en', 'km']) for (const width of [390, 768, 1280, 1440, 1536, 1600, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openPhase06Fixture(page, 'admin-reports', { app: 'frontend-admin', lang });
    await page.route('**/api/v1/admin/packages', route => route.fulfill({ json: { data: plans } }));
    await page.route('**/api/v1/admin/reports/**', route => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      if (path.endsWith('/definitions')) return route.fulfill({ json: { data: { definitions: [definition] } } });
      const id = url.searchParams.get('packageId');
      return route.fulfill({ json: { data: { definition, metadata: { snapshotId: `layout-fixture-${id ? id.padStart(3, '0') : 'all'}`, generatedAt: '2026-12-19T10:00:00Z', filters: {} },
        filteredSummary: { confirmedReceiptsByCurrency: { USD: 0, KHR: 0 }, pendingValueByCurrency: { USD: 0, KHR: 0 }, failedValueByCurrency: { USD: 0, KHR: 0 } }, rows: [], series: [], totalElements: 0, totalPages: 0, page: 0, size: 20 } } });
    });
    await page.goto('http://127.0.0.1:5174/reports?report=payments&from=2026-12-19&to=2026-12-20&preset=today');
    const select = page.getByLabel(lang === 'en' ? 'Plan type' : 'ប្រភេទគម្រោង', { exact: true });
    await expect(select).toBeEnabled();
    await expect(page.locator('.management-reports')).toContainText('layout-fixture-all');
    await expect(page.locator('.management-reports')).toHaveAttribute('aria-busy', 'false');
    await page.evaluate(() => document.fonts.ready);
    const before = await measure(page);
    if ([390, 1536, 1920].includes(width)) await page.screenshot({ path: `${directory}/${stage}-${lang}-${width}-all.png` });
    await select.selectOption('11');
    await expect(page.locator('.management-reports')).toContainText('layout-fixture-011');
    await expect(page.locator('.management-reports')).toHaveAttribute('aria-busy', 'false');
    const filtered = await measure(page);
    const delta = filtered.height - before.height;
    if (stage === 'after') {
      expect(Math.abs(delta)).toBeLessThan(1);
      for (const key of ['x', 'y', 'width', 'height']) {
        expect(Math.abs(filtered.controls[key] - before.controls[key])).toBeLessThan(1);
        expect(Math.abs(filtered.plan[key] - before.plan[key])).toBeLessThan(1);
      }
      await page.locator('.kr-toolbar').getByRole('button', { name: lang === 'en' ? 'Clear filters' : 'សម្អាតតម្រង', exact: true }).click();
      await expect(select).toHaveValue('');
      await expect(page.locator('.management-reports')).toContainText('layout-fixture-all');
      expect(Math.abs((await measure(page)).height - before.height)).toBeLessThan(1);
      await select.selectOption('11');
      await expect(page.locator('.management-reports')).toContainText('layout-fixture-011');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if ([390, 1536, 1920].includes(width)) await page.screenshot({ path: `${directory}/${stage}-${lang}-${width}-basic.png` });
    results.push({ lang, width, before, filtered, delta });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(`${directory}/${stage}-results.json`, JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results.map(({ lang, width, delta }) => ({ lang, width, heightDelta: delta })), null, 2));
