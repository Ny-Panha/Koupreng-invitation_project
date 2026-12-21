import { chromium, expect } from '../../apps/frontend-user/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../apps/frontend-user/node_modules/@axe-core/playwright/dist/index.mjs';
import { openPhase06Fixture } from '../../apps/frontend-user/tests/e2e/support/phase06Fixtures.js';
import { mkdir, writeFile } from 'node:fs/promises';

process.env.PLAYWRIGHT_ADMIN_URL = 'http://127.0.0.1:5174';
const directory = 'docs/qa/evidence/admin-report-plan-filter';
await mkdir(directory, { recursive: true });
const plans = ['Free', 'Basic', 'Pro', 'Premium', 'Legacy plan'].map((packageName, index) => ({ id: 10 + index, packageName, code: packageName.toUpperCase().replace(' ', '_'), active: index !== 4 }));
const codes = ['payments', 'reconciliation', 'subscriptions'];
const definitions = codes.map(code => ({ code, titleEn: `Plan report: ${code}`, titleKm: `របាយការណ៍គម្រោង ${code}`, defaultDateDimension: 'createdAt', dateDimensions: ['createdAt'],
  filters: code === 'subscriptions' ? ['status', 'paymentStatus', 'provider', 'currency', 'packageId', 'source', 'search'] : ['paymentType', 'paymentStatus', 'provider', 'currency', 'packageId', 'search'],
  columns: [{ key: 'title', labelEn: 'Record', labelKm: 'កំណត់ត្រា', type: 'TEXT' }], notes: [] }));
const results = [];
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const lang of ['en', 'km']) for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openPhase06Fixture(page, 'admin-reports', { app: 'frontend-admin', lang });
    let failPlans = false;
    const requests = [];
    await page.route('**/api/v1/admin/packages', route => failPlans
      ? route.fulfill({ status: 503, json: { message: 'Fixture catalog unavailable' } })
      : route.fulfill({ json: { data: plans } }));
    await page.route('**/api/v1/admin/reports/**', route => {
      if (route.request().method() !== 'GET') return route.abort();
      const url = new URL(route.request().url());
      requests.push({ path: url.pathname, query: Object.fromEntries(url.searchParams) });
      if (url.pathname.endsWith('/definitions')) return route.fulfill({ json: { data: { definitions } } });
      const exporting = url.pathname.endsWith('/export/csv');
      if (exporting) return route.fulfill({ contentType: 'text/csv', headers: { 'Content-Disposition': 'attachment; filename="plan-report.csv"' }, body: `Plan,Package ID\nPro,${url.searchParams.get('packageId')}\n` });
      const definition = definitions.find(item => url.pathname.endsWith(`/${item.code}`));
      if (!definition) return route.abort();
      const id = url.searchParams.get('packageId');
      const selected = id ? plans.filter(plan => String(plan.id) === id) : plans;
      return route.fulfill({ json: { data: {
        definition, metadata: { snapshotId: `fixture-${definition.code}-${id || 'all'}`, generatedAt: '2026-12-19T10:00:00Z', filters: id ? { packageId: id } : {} },
        rows: selected.map(plan => ({ id: plan.id, title: `${plan.packageName} record` })), filteredSummary: {}, series: [], totalElements: selected.length, totalPages: selected.length ? 1 : 0, page: 0, size: 20,
      } } });
    });
    const label = lang === 'en' ? 'Plan type' : 'ប្រភេទគម្រោង';
    for (const code of codes) {
      await page.goto(`http://127.0.0.1:5174/reports?report=${code}&from=2026-11-20&to=2026-12-20&preset=last30`);
      const select = page.getByLabel(label, { exact: true });
      await expect(select).toBeEnabled();
      await expect(select.locator('option')).toHaveCount(6);
      for (const id of ['10', '11', '12']) {
        await select.selectOption(id);
        await expect(page.locator('.report-ledger tbody tr')).toHaveCount(1);
        await expect(page.locator('.report-ledger')).toContainText(`${plans.find(plan => String(plan.id) === id).packageName} record`);
        expect(new URL(page.url()).searchParams.get('packageId')).toBe(id);
        expect(new URL(page.url()).searchParams.get('from')).toBe('2026-11-20');
      }
      await page.reload();
      await expect(select).toHaveValue('12');
      await expect(select).toBeEnabled();
      if (width === 1440 && code === 'subscriptions') {
        const violations = (await new AxeBuilder({ page }).include('.report-plan-filter').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()).violations;
        expect(violations).toEqual([]);
        await page.screenshot({ path: `${directory}/${lang}-subscriptions-${width}.png` });
      }
      if (code === 'payments') {
        await page.screenshot({ path: `${directory}/${lang}-payments-${width}.png` });
        if (lang === 'en' && width === 1440) {
          await page.getByRole('button', { name: 'Export report', exact: true }).click();
          const download = page.waitForEvent('download');
          await page.getByRole('button', { name: 'CSV · All filtered records', exact: true }).click();
          await download;
          expect(requests.some(request => request.path.endsWith('/export/csv') && request.query.packageId === '12')).toBe(true);
          failPlans = true;
          await page.reload();
          await expect(page.getByRole('alert')).toContainText('Plans could not be loaded. Try again.');
          await expect(select).toHaveValue('12');
          await expect(select).toBeDisabled();
          failPlans = false;
          await page.getByRole('button', { name: 'Try again', exact: true }).click();
          await expect(select).toBeEnabled();
          await expect(select).toHaveValue('12');
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      results.push({ lang, width, code, namedPlans: 5, filterAndReload: 'passed', overflow: false });
    }
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(`${directory}/results.json`, JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
