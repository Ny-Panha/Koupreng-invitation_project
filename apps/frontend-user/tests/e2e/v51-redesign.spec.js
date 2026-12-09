import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fixtures } from './support/studioFixtures.js';
import { installUxFixtures, uxPlans } from './support/uxFixtures.js';
import { signatureFixtures } from './support/signatureFixtures.js';

const AFTER_DIR = fileURLToPath(new URL('../../../../output/v51-codex-captures/', import.meta.url));
const VIEWPORTS = [320, 375, 390, 430, 667, 768, 900, 1024, 1440, 1920];

const FULL_TEMPLATES = [
  { id: 10, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', category: 'FLORAL', status: 'ACTIVE', premium: false, price: 0, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
  { id: 11, code: 'khmer-celestial', name: 'Khmer Celestial', category: 'TRADITIONAL', status: 'ACTIVE', premium: false, price: 0, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
  { id: 12, code: 'royal-garden-cinematic', name: 'Royal Garden', category: 'LUXURY', status: 'ACTIVE', premium: true, price: 29, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
  { id: 13, code: 'silk-heritage', name: 'Silk Heritage', category: 'TRADITIONAL', status: 'ACTIVE', premium: false, price: 0, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
  { id: 14, code: 'withjoy-modern-portal', name: 'Modern Portal', category: 'MODERN', status: 'ACTIVE', premium: true, price: 29, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
  { id: 15, code: 'emerald-canva-luxe-wedding', name: 'Emerald Luxe', category: 'LUXURY', status: 'ACTIVE', premium: true, price: 29, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
  { id: 30, code: 'event-essential', name: 'Event Essential', category: 'MINIMALIST', status: 'ACTIVE', premium: false, price: 0, currency: 'USD', supportedEventTypes: ['WEDDING', 'BIRTHDAY', 'CORPORATE'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
];

async function installPublicTemplates(page) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/v1/templates') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: FULL_TEMPLATES }) });
    }
    if (url.pathname.endsWith('/packages')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: uxPlans }) });
    }
    if (url.pathname.endsWith('/i18n/messages')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { messages: {} } }) });
    }
    return route.fallback();
  });
}

async function installDashboardWithFinances(page, lang = 'en') {
  await signatureFixtures(page, { lang });
  await page.route('**/api/v1/invitations/101/budget-items', (route) =>
    route.fulfill({
      json: {
        data: [
          { id: 1, category: 'Venue', estimatedCost: 3000, actualCost: 3200, currency: 'USD' },
          { id: 2, category: 'Catering', estimatedCost: 1500, actualCost: 1200, currency: 'USD' },
          { id: 3, category: 'Flowers', estimatedCost: 1200000, actualCost: 980000, currency: 'KHR' },
        ],
      },
    })
  );
  await page.route('**/api/v1/invitations/101/gifts', (route) =>
    route.fulfill({
      json: {
        data: [
          { id: 1, guestName: 'Dara', amount: 150, currency: 'USD' },
          { id: 2, guestName: 'Sophea', amount: 400000, currency: 'KHR' },
        ],
      },
    })
  );
  await page.route('**/api/v1/invitations/101/check-in/summary', (route) =>
    route.fulfill({ json: { data: { totalGuests: 31, checkedIn: 7, remaining: 24 } } })
  );
}

test('captures V5.1 after baseline matrix and verifies Axe + zero horizontal overflow across public & workspace routes', async ({ browser }) => {
  test.setTimeout(180000);
  await mkdir(AFTER_DIR, { recursive: true });
  const metrics = [];
  const axeSummary = [];

  for (const [lang, theme, width, height] of [
    ['en', 'light', 1440, 900],
    ['km', 'dark', 390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', timezoneId: 'Asia/Phnom_Penh' });
    const page = await context.newPage();
    await page.addInitScript(
      ({ mode, language }) => {
        localStorage.setItem('koupreng.colorMode', mode);
        localStorage.setItem('koupreng.lang', language);
      },
      { mode: theme, language: lang }
    );

    // Public routes
    await page.unrouteAll({ behavior: 'wait' });
    await installPublicTemplates(page);
    for (const [name, url] of [
      ['home', '/'],
      ['templates', '/templates'],
      ['pricing', '/pricing'],
      ['contact', '/contact'],
    ]) {
      const started = Date.now();
      await page.goto(url);
      if (url === '/templates') await page.waitForSelector('.kp-design-card', { timeout: 10000 });
      if (url === '/pricing') await page.waitForSelector('.kp-plan-card', { timeout: 10000 });
      if (url === '/contact') await page.waitForSelector('.kp-contact-panel', { timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      const elapsedMs = Date.now() - started;
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `${name} overflow at ${lang} ${theme} ${width}`).toBe(false);

      const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      axeSummary.push({ name, lang, theme, width, violations: scan.violations.map((v) => v.id) });
      expect(
        scan.violations.map((v) => `${v.id}:${v.nodes[0]?.html || ''}`),
        `${name} Axe ${lang}/${theme}`
      ).toEqual([]);

      await page.screenshot({ path: `${AFTER_DIR}${name}-${lang}-${theme}-${width}.png`, animations: 'disabled' });
      metrics.push({ name, lang, theme, width, elapsedMs, overflow });
    }

    // Dashboard (with separated USD/KHR & funnel analytics)
    await page.unrouteAll({ behavior: 'wait' });
    await installDashboardWithFinances(page, lang);
    const dashStarted = Date.now();
    await page.goto('/app/events/101');
    await page.waitForSelector('.overview-analytics-row svg', { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const dashMs = Date.now() - dashStarted;
    const dashOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(dashOverflow, `dashboard overflow at ${lang} ${theme} ${width}`).toBe(false);
    await expect(page.locator('.overview-analytics-row h2, .overview-analytics-row h3')).toHaveCount(3);
    const dashScan = await new AxeBuilder({ page }).include('#event-module-content').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    axeSummary.push({ name: 'dashboard', lang, theme, width, violations: dashScan.violations.map((v) => v.id) });
    expect(dashScan.violations.map((v) => v.id)).toEqual([]);
    await page.screenshot({ path: `${AFTER_DIR}dashboard-${lang}-${theme}-${width}.png`, animations: 'disabled' });
    metrics.push({ name: 'dashboard', lang, theme, width, elapsedMs: dashMs, overflow: dashOverflow });

    // Studio V3.1 flat form
    await page.unrouteAll({ behavior: 'wait' });
    await fixtures(page, lang, { template: FULL_TEMPLATES[0] });
    const studioStarted = Date.now();
    await page.goto('/app/events/101/invitation?section=eventInfo');
    await page.waitForSelector('.invitation-studio', { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const studioMs = Date.now() - studioStarted;
    await expect(page.locator('.pe-editor-scroll-body .studio-subsection')).toHaveCount(0);
    await expect(page.getByRole('button', { name: lang === 'en' ? 'Focus section' : 'ផ្ដោតលើផ្នែកនេះ', exact: true })).toHaveCount(0);
    const studioOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(studioOverflow, `studio overflow at ${lang} ${theme} ${width}`).toBe(false);
    const studioScan = await new AxeBuilder({ page }).include('.invitation-studio').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    axeSummary.push({ name: 'studio', lang, theme, width, violations: studioScan.violations.map((v) => v.id) });
    expect(studioScan.violations.map((v) => v.id)).toEqual([]);
    await page.screenshot({ path: `${AFTER_DIR}studio-${lang}-${theme}-${width}.png`, animations: 'disabled' });
    metrics.push({ name: 'studio', lang, theme, width, elapsedMs: studioMs, overflow: studioOverflow });

    // Wizard
    await page.unrouteAll({ behavior: 'wait' });
    await installUxFixtures(page, lang);
    const wizStarted = Date.now();
    await page.goto('/app/events/new');
    await page.waitForSelector('.event-create', { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const wizMs = Date.now() - wizStarted;
    const wizOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(wizOverflow, `wizard overflow at ${lang} ${theme} ${width}`).toBe(false);
    await page.screenshot({ path: `${AFTER_DIR}wizard-${lang}-${theme}-${width}.png`, animations: 'disabled' });
    metrics.push({ name: 'wizard', lang, theme, width, elapsedMs: wizMs, overflow: wizOverflow });
    await context.close();
  }

  await writeFile(`${AFTER_DIR}manifest.json`, JSON.stringify({ metrics, axeSummary }, null, 2));
});

test('verifies real first-page posters, interactive switcher, filters and chart-isolation boundary', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const chartRequests = [];
  page.on('request', (req) => {
    if (/ChartRenderer|vendor-echarts/.test(req.url())) chartRequests.push(req.url());
  });

  await page.addInitScript(() => localStorage.setItem('koupreng.lang', 'en'));
  await installPublicTemplates(page);
  await page.goto('/');
  const stage = page.locator('.public-demo-device');
  const live = stage.locator('iframe.kp-first-page-iframe');
  await expect(live).toHaveCount(1);
  await expect(live).toHaveAttribute('inert', '');
  await expect(live).toHaveAttribute('src', /khmer-floral-gold\?embed=demo/);
  const imgBroken = await page.evaluate(() =>
    [...document.querySelectorAll('.kp-design-card img, .public-demo-device img')].filter((img) => img.complete && img.naturalWidth === 0).length
  );
  expect(imgBroken).toBe(0);

  await page.goto('/templates');
  await expect(page.locator('.tp-framing-toggle')).toBeVisible();
  await page.getByRole('button', { name: 'Device', exact: true }).click();
  await expect(page.locator('.kp-design-grid')).toHaveClass(/tp-grid--device/);
  const posterUrls = await page.evaluate(() =>
    [...document.querySelectorAll('.kp-design-card img')].map((img) => img.getAttribute('src'))
  );
  expect(posterUrls.length).toBeGreaterThan(0);
  expect(posterUrls.every((src) => src && src.includes('/images/marketing/previews/'))).toBe(true);
  const quick = page.getByRole('button', { name: 'Quick preview Khmer Floral Gold' });
  await quick.click();
  const dialog = page.getByRole('dialog', { name: 'Khmer Floral Gold' });
  await expect(dialog.locator('iframe')).toHaveAttribute('src', /khmer-floral-gold\?embed=demo/);
  await expect(dialog.locator('iframe')).toHaveClass(/is-ready/);
  await dialog.locator('iframe').focus();
  await page.keyboard.press('Escape');
  await expect(quick).toBeFocused();

  await page.goto('/pricing');
  await page.goto('/contact');
  await installUxFixtures(page, 'en');
  await page.goto('/app/events');
  await page.goto('/app/events/101/guests');
  await page.goto('/app/events/101/budget');
  await page.goto('/app/events/101/reports');
  expect(chartRequests, 'ChartRenderer must never be requested outside Dashboard').toEqual([]);
});

test('checks zero horizontal overflow across all responsive viewports on key pages', async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => localStorage.setItem('koupreng.lang', 'en'));
  await installPublicTemplates(page);
  for (const route of ['/', '/templates']) {
    await page.goto(route);
    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: width === 667 ? 375 : 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `${route} at width ${width}`).toBe(false);
    }
  }
});
