import { chromium, expect } from '../../apps/frontend-user/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../apps/frontend-user/node_modules/@axe-core/playwright/dist/index.mjs';
import { openPhase06Fixture } from '../../apps/frontend-user/tests/e2e/support/phase06Fixtures.js';
import { mkdir, writeFile } from 'node:fs/promises';

process.env.PLAYWRIGHT_ADMIN_URL = 'http://127.0.0.1:5174';
const directory = 'docs/qa/evidence/admin-report-navigation';
await mkdir(directory, { recursive: true });
const codes = ['executive', 'payments', 'reconciliation', 'invitations', 'users', 'subscriptions', 'engagement', 'templates', 'system', 'dictionary'];
const definitions = codes.map(code => ({
  code, titleEn: `Report: ${code}`, titleKm: `របាយការណ៍ ${code}`, defaultDateDimension: 'createdAt', dateDimensions: ['createdAt'], filters: [],
  columns: [{ key: 'title', labelEn: 'Record', labelKm: 'កំណត់ត្រា', type: 'TEXT' }], notes: [],
}));
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const lang of ['en', 'km']) for (const width of [320, 390, 768, 1024, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => localStorage.setItem('koupreng.admin.sidebarCollapsed', 'false'));
    const page = await context.newPage();
    await openPhase06Fixture(page, 'admin-reports', { app: 'frontend-admin', lang });
    await page.route('**/api/v1/admin/reports/**', route => {
      if (route.request().method() !== 'GET') return route.abort();
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('/definitions')) return route.fulfill({ json: { data: { definitions } } });
      const code = url.pathname.split('/').at(-1);
      const definition = definitions.find(item => item.code === code);
      return definition ? route.fulfill({ json: { data: {
        definition, metadata: { snapshotId: `navigation-fixture-${code}`, generatedAt: '2026-12-19T10:00:00Z', timezone: 'Asia/Phnom_Penh', filters: {} },
        report: code, rows: [], filteredSummary: {}, series: [], notices: [], totalElements: 0, totalPages: 0, page: 0, size: 20,
      } } }) : route.fallback();
    });
    await page.goto('http://127.0.0.1:5174/reports?report=executive&from=2026-11-20&to=2026-12-20&preset=last30');
    await expect(page.locator('.kr-report-title')).toContainText('executive');
    await expect(page.locator('.kr-nav')).toHaveCount(0);
    const mobile = width < 1024;
    const open = async () => {
      if (mobile) await page.getByRole('button', { name: lang === 'en' ? 'Open navigation' : 'បើកម៉ឺនុយ', exact: true }).click();
      return mobile ? page.locator('#admin-mobile-navigation') : page.locator('.admin-sidebar');
    };
    let navigation = await open();
    const toggle = navigation.locator('.admin-nav-disclosure');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(navigation.locator('.admin-nav-sublist')).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(navigation.locator('.admin-nav-sublist a')).toHaveCount(10);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${directory}/after-${lang}-${width}-expanded.png` });
    for (const code of codes) {
      await navigation.locator(`a[href*="report=${code}"]`).click();
      await expect(page.locator('.kr-report-title')).toContainText(code);
      expect(new URL(page.url()).searchParams.get('from')).toBe('2026-11-20');
      expect(new URL(page.url()).searchParams.get('to')).toBe('2026-12-20');
      if (mobile) {
        await expect(page.locator('#admin-mobile-navigation')).toHaveCount(0);
        navigation = await open();
      }
      await expect(navigation.locator('.admin-nav-sublist [aria-current="page"]')).toHaveCount(1);
    }
    if (width === 1440) {
      const violations = (await new AxeBuilder({ page }).include('.admin-nav-disclosure').include('.admin-nav-sublist').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()).violations;
      expect(violations).toEqual([]);
      await navigation.locator('.admin-nav-disclosure').click();
      await page.screenshot({ path: `${directory}/after-${lang}-1440-collapsed.png` });
      await page.getByRole('button', { name: lang === 'en' ? 'Compact navigation' : 'បង្រួមរបារចំហៀង' }).click();
      await navigation.locator('.admin-nav-disclosure').click();
      await expect(navigation.locator('.admin-nav-sublist')).toBeVisible();
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.evaluate(() => {
        document.documentElement.classList.add('dark');
        document.documentElement.dataset.colorMode = 'dark';
      });
      const darkViolations = (await new AxeBuilder({ page }).include('.admin-nav-disclosure').include('.admin-nav-sublist').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()).violations;
      expect(darkViolations).toEqual([]);
      await page.screenshot({ path: `${directory}/after-${lang}-1440-dark.png` });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    results.push({ lang, width, reports: 10, duplicatePanel: false, datesPreserved: true, keyboardToggle: true, overflow: false });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(`${directory}/results.json`, JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
