import { test, expect } from '@playwright/test';
import process from 'node:process';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { signatureFixtures } from './support/signatureFixtures';
import { fixtures as studioFixtures } from './support/studioFixtures';
import { installUxFixtures, uxTemplates } from './support/uxFixtures';
import { chooseStudioSection } from './support/studioNavigationActions';

const evidenceDir = process.env.V52_EVIDENCE_DIR || '../../output/v52-verification';

async function settleFirstPages(page) {
  for (const image of await page.locator('.kp-design-card .kp-first-page-poster').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate(node => node.naturalWidth)).toBeGreaterThan(0);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function installPublicMarketingFixtures(page, { lang = 'km', theme = 'light' } = {}) {
  await page.addInitScript(({ lang, theme }) => {
    localStorage.setItem('koupreng.lang', lang);
    localStorage.setItem('koupreng.colorMode', theme);
  }, { lang, theme });

  const templates = [
    { id: 10, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', category: 'TRADITIONAL', status: 'ACTIVE', premium: true, price: 25, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
    { id: 11, code: 'royal-garden-cinematic', name: 'Royal Garden', category: 'FLORAL', status: 'ACTIVE', premium: true, price: 29, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
    { id: 12, code: 'silk-heritage', name: 'Silk Heritage', category: 'TRADITIONAL', status: 'ACTIVE', premium: false, price: 0, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
    { id: 13, code: 'the-digital-yes-wedding', name: 'The Digital Yes', category: 'EDITORIAL', status: 'ACTIVE', premium: true, price: 19, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['EN', 'BOTH'] },
    { id: 14, code: 'emerald-canva-luxe-wedding', name: 'Emerald Luxe', category: 'MODERN', status: 'ACTIVE', premium: true, price: 24, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['EN', 'BOTH'] },
    ...uxTemplates.map((tpl, idx) => ({
      ...tpl,
      id: tpl.id || idx + 30,
      status: 'ACTIVE',
      premium: false,
      price: 0,
      currency: 'USD',
    })),
  ];

  const offers = [
    { id: 1, code: 'ESSENTIAL', packageName: 'Essential', price: '19', currency: 'USD', durationDays: 60, maxInvitations: 1, maxGuestsPerInvitation: 200, premiumTemplatesEnabled: false, seatingEnabled: false, qrCheckInEnabled: false, active: true },
    { id: 2, code: 'HERITAGE', packageName: 'Heritage', price: '39', currency: 'USD', durationDays: 120, maxInvitations: 3, maxGuestsPerInvitation: 500, premiumTemplatesEnabled: true, seatingEnabled: true, qrCheckInEnabled: true, active: true },
    { id: 3, code: 'ROYAL', packageName: 'Royal Atelier', price: '160000', currency: 'KHR', durationDays: 365, maxInvitations: 10, maxGuestsPerInvitation: 1200, premiumTemplatesEnabled: true, seatingEnabled: true, qrCheckInEnabled: true, active: true },
  ];

  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/auth/me') return route.fulfill({ status: 401, json: { message: 'No session' } });
    if (path.endsWith('/packages')) return route.fulfill({ json: { data: offers } });
    if (path.endsWith('/templates')) return route.fulfill({ json: { data: templates } });
    if (path.endsWith('/i18n/messages')) return route.fulfill({ json: { data: { messages: {} } } });
    if (path.endsWith('/contact') && route.request().method() === 'POST') {
      return route.fulfill({ json: { data: { accepted: true } } });
    }
    if (route.request().method() !== 'GET') return route.fulfill({ status: 405, json: { message: 'Blocked mutation' } });
    return route.fulfill({ json: { data: [] } });
  });
}

test('V5.2 public marketing, templates, pricing, contact & accessibility', async ({ page }) => {
  test.setTimeout(180000);
  await mkdir(evidenceDir, { recursive: true });
  const errors = [];
  const scans = [];
  page.on('pageerror', err => errors.push(err.message));

  await installPublicMarketingFixtures(page, { lang: 'en', theme: 'light' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Signature', { exact: true })).toHaveCount(0);
  await settleFirstPages(page);
  await page.screenshot({ path: `${evidenceDir}/home-en-light-1440.png`, fullPage: true });

  for (const width of [360, 390, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `home width ${width}`).toBe(true);
  }
  const homeAxe = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  scans.push({ route: '/', lang: 'en', theme: 'light', width: 1440, violations: homeAxe.violations.map(v => v.id) });
  expect(homeAxe.violations).toEqual([]);

  await page.goto('/templates');
  await expect(page.locator('.kp-design-card').first()).toBeVisible();
  // Ensure badge sits in tag strip below media, not overlaying top-left of template preview artwork
  const mediaBadgeCount = await page.locator('.kp-design-media-wrap .tp-card-badge').count();
  expect(mediaBadgeCount).toBe(0);
  await settleFirstPages(page);
  await page.screenshot({ path: `${evidenceDir}/templates-en-light-1440.png`, fullPage: true });
  const tplAxe = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  scans.push({ route: '/templates', lang: 'en', theme: 'light', width: 1440, violations: tplAxe.violations.map(v => v.id) });
  expect(tplAxe.violations).toEqual([]);

  await page.goto('/pricing');
  await expect(page.locator('.kp-plan-card').first()).toBeVisible();
  await page.screenshot({ path: `${evidenceDir}/pricing-en-light-1440.png`, fullPage: true });
  const pricingAxe = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  scans.push({ route: '/pricing', lang: 'en', theme: 'light', width: 1440, violations: pricingAxe.violations.map(v => v.id) });
  expect(pricingAxe.violations).toEqual([]);

  await page.goto('/contact');
  await expect(page.locator('.kp-contact-panel')).toBeVisible();
  const contactAxe = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  scans.push({ route: '/contact', lang: 'en', theme: 'light', width: 1440, violations: contactAxe.violations.map(v => v.id) });
  expect(contactAxe.violations).toEqual([]);

  // Mobile KM Dark pass + Header drawer Esc focus restore
  await installPublicMarketingFixtures(page, { lang: 'km', theme: 'dark' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  const menuBtn = page.locator('.kp-menu-trigger');
  await menuBtn.click();
  await expect(page.locator('#public-mobile-navigation')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#public-mobile-navigation')).not.toBeVisible();
  await expect(menuBtn).toBeFocused();
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight * 0.45);
    await new Promise(r => setTimeout(r, 400));
    window.scrollTo(0, 0);
  });
  await settleFirstPages(page);
  await page.screenshot({ path: `${evidenceDir}/home-km-dark-390.png`, fullPage: true });

  await page.goto('/templates');
  await expect(page.locator('.kp-design-card').first()).toBeVisible();
  const cardTop = await page.locator('.kp-design-card').first().boundingBox();
  expect(cardTop?.y ?? 9999).toBeLessThan(720);
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight * 0.65);
    await new Promise(r => setTimeout(r, 400));
    window.scrollTo(0, 0);
  });
  await settleFirstPages(page);
  await page.screenshot({ path: `${evidenceDir}/templates-km-dark-390.png`, fullPage: true });

  await page.goto('/contact');
  await expect(page.locator('.kp-contact-panel')).toBeVisible();
  await page.screenshot({ path: `${evidenceDir}/contact-km-dark-390.png`, fullPage: true });

  expect(errors).toEqual([]);
  await writeFile(`${evidenceDir}/public-verification.json`, JSON.stringify({ errors, scans }, null, 2));
});

test('V5.2 dashboard grid alignment, charts, studio flat panels & wizard first-page stage', async ({ page }) => {
  test.setTimeout(180000);
  await mkdir(evidenceDir, { recursive: true });
  const errors = [];
  const scans = [];
  page.on('pageerror', err => errors.push(err.message));

  await signatureFixtures(page, { lang: 'en' });
  await page.route('**/api/v1/invitations/101/analytics?*', route => {
    const query = new URL(route.request().url()).searchParams;
    const from = query.get('from'), to = query.get('to');
    const days = [];
    for (const date = new Date(`${from}T00:00:00Z`); date.toISOString().slice(0, 10) <= to; date.setUTCDate(date.getUTCDate() + 1)) {
      const i = days.length;
      days.push({ date: date.toISOString().slice(0, 10), guestRecordsCreated: i % 6, latestRsvpRecords: (i % 5) + 2, attendingRecords: i % 5, declinedRecords: 1, maybeRecords: 1, activeCheckInRecords: i % 3 });
    }
    return route.fulfill({ json: { data: { from, to, timezone: 'Asia/Phnom_Penh', days, current: { guestRecords: 31 } } } });
  });
  await page.route('**/api/v1/invitations/101/check-in/summary', route =>
    route.fulfill({ json: { data: { totalGuests: 31, checkedIn: 7, remaining: 24 } } }));

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/app/events/101');
  await expect(page.locator('.overview-trend .is-line svg')).toBeVisible();
  await expect(page.locator('.overview-analytics-card').first()).toBeVisible();

  // Verify 3-card analytics row aligns USD and KHR side-by-side at same Y and same title baseline
  const boxes = await page.locator('.overview-analytics-row > .overview-analytics-card').evaluateAll(cards =>
    cards.map(card => ({
      y: Math.round(card.getBoundingClientRect().y),
      headingY: Math.round(card.querySelector('h2')?.getBoundingClientRect().y || 0),
    })));
  expect(boxes.length).toBe(3);
  expect(Math.abs(boxes[1].y - boxes[2].y)).toBeLessThanOrEqual(4);
  expect(Math.abs(boxes[1].headingY - boxes[2].headingY)).toBeLessThanOrEqual(4);

  const dashAxe = await new AxeBuilder({ page }).include('#event-module-content').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  scans.push({ route: '/app/events/101', lang: 'en', theme: 'light', width: 1440, violations: dashAxe.violations.map(v => v.id) });
  expect(dashAxe.violations).toEqual([]);
  await page.screenshot({ path: `${evidenceDir}/dashboard-en-light-1440.png`, fullPage: true });

  await page.addInitScript(() => {
    localStorage.setItem('koupreng.lang', 'km');
    localStorage.setItem('koupreng.colorMode', 'dark');
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('.overview-trend .is-line svg')).toBeVisible();
  const dashKmAxe = await new AxeBuilder({ page }).include('#event-module-content').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  scans.push({ route: '/app/events/101', lang: 'km', theme: 'dark', width: 390, violations: dashKmAxe.violations.map(v => v.id) });
  expect(dashKmAxe.violations).toEqual([]);
  await page.screenshot({ path: `${evidenceDir}/dashboard-km-dark-390.png`, fullPage: true });

  // Studio V3.1 zero nested details in sidebar sections
  await page.addInitScript(() => {
    localStorage.setItem('koupreng.lang', 'en');
    localStorage.setItem('koupreng.colorMode', 'light');
  });
  await page.unrouteAll({ behavior: 'wait' });
  await studioFixtures(page, 'en', { template: { id: 10, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', supportedEventTypes: ['WEDDING'] } });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/app/events/101/invitation');
  await expect(page.locator('.invitation-studio')).toBeVisible();
  const studioTabs = await page.locator('[data-studio-tab]').evaluateAll(nodes =>
    nodes.map(node => node.dataset.studioTab).filter(value => value && value !== 'ticketsQr'));
  expect(studioTabs.length).toBeGreaterThanOrEqual(4);
  for (const tab of studioTabs) {
    await chooseStudioSection(page, tab);
    await expect(page.locator('.pe-editor-scroll-body .studio-flat-group details')).toHaveCount(0);
  }
  await chooseStudioSection(page, 'designCover');
  await expect(page.frameLocator('iframe').locator('.kfg-invitation')).toBeVisible({timeout:20000});
  await page.screenshot({ path: `${evidenceDir}/studio-en-light-1440.png`, fullPage: true });

  // Event Wizard Step 4 uses TemplateFirstPageStage
  await page.unrouteAll({ behavior: 'wait' });
  await installUxFixtures(page);
  await page.goto('/app/events/new');
  await page.getByRole('button', { name: 'Wedding', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel(/Event title/).fill('Sokha & Dara Wedding');
  await page.getByLabel(/Groom name/).fill('Sokha');
  await page.getByLabel(/Bride name/).fill('Dara');
  await page.locator('#event-photo-input').setInputFiles({
    name: 'cover.webp',
    mimeType: 'image/webp',
    buffer: await readFile(new URL('../../public/images/wedding/couple-hero-meadow.webp', import.meta.url)),
  });
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('#step-3-schedule')).toBeVisible();
  await page.getByLabel(/Event date/).fill('2027-12-20');
  await page.getByLabel(/Event time/).fill('17:30');
  await page.getByLabel('Venue', { exact: true }).fill('Phnom Penh');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('#event-design-options .event-template-stage')).toBeVisible();
  await page.screenshot({ path: `${evidenceDir}/wizard-step4-en-light-1440.png`, fullPage: true });

  expect(errors).toEqual([]);
  await writeFile(`${evidenceDir}/workspace-verification.json`, JSON.stringify({ errors, scans, dashboardBoxes: boxes }, null, 2));
});
