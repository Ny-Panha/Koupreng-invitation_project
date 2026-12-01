import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { fixtures } from './support/studioFixtures.js';
import { installUxFixtures } from './support/uxFixtures.js';
import { modernizationFixtures } from './support/modernizationFixtures.js';
import { signatureFixtures } from './support/signatureFixtures.js';

const stage = process.env.V50_STAGE || 'after';
const directory = fileURLToPath(new URL('../../../../output/v50-runs/redesign/', import.meta.url));
const floral = { id: 10, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', supportedEventTypes: ['WEDDING'] };
const cover = await readFile(new URL('./support/fixtures/ticket-qr.png', import.meta.url));

async function capture(page, name) {
  await mkdir(directory, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${directory}${stage}-${name}.png`, animations: 'disabled' });
}

for (const [language, theme, width] of [['km', 'dark', 390], ['en', 'light', 1440]]) {
  test(`Floral Gold opens in one editor and validates on Publish (${language}, ${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.addInitScript(mode => localStorage.setItem('koupreng.colorMode', mode), theme);
    const { writes } = await fixtures(page, language, { template: floral, event: { venueAddress: 'Phnom Penh' } });
    await page.goto('/app/events/101/invitation?mode=guided&section=eventInfo#form');
    const groom = page.locator('input[name="groomName"]');
    const bride = page.locator('input[name="brideName"]');
    await expect(groom).toBeVisible();
    if (stage !== 'before') {
      await expect(page).toHaveURL(/invitation\?section=eventInfo#form$/);
      await expect(page.locator('.studio-guide-modes, .studio-field-state, .studio-field-help')).toHaveCount(0);
    }
    await capture(page, `floral-${language}-${theme}-${width}`);
    if (stage === 'before') return;

    await bride.fill('');
    await expect(bride).not.toHaveAttribute('aria-invalid', 'true');
    await page.locator('.studio-action--publish').click();
    await expect(bride).toBeFocused();
    await expect(bride).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.studio-field-error')).toBeVisible();
    const scan = await new AxeBuilder({ page }).include('.invitation-studio').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(scan.violations.map(violation => violation.id)).toEqual([]);
    await capture(page, `floral-error-${language}-${theme}-${width}`);
    await page.locator('.studio-action--save').click();
    await expect.poll(() => writes.some(row => row.kind === 'invitation' && row.event.brideName === '')).toBe(true);
    await bride.fill(language === 'en' ? 'Sophea' : 'សុភា');
    await expect(bride).not.toHaveAttribute('aria-invalid', 'true');
    if (width === 390) await page.locator('.studio-action--preview').click();
    await page.getByRole('tab', { name: language === 'en' ? 'Full invitation' : 'មាតិកាពេញ' }).click();
    const invitation = page.frameLocator('.pe-preview-column iframe').locator('.kfg-invitation');
    await expect(invitation).toBeVisible({ timeout: 20000 });
    await expect(invitation).toContainText(language === 'en' ? 'Sophea' : 'សុភា');
    await capture(page, `floral-corrected-${language}-${theme}-${width}`);
  });
}

test('wizard exposes all five steps with contextual errors and retained input', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installUxFixtures(page);
  await page.goto('/app/events/new');
  const next = () => page.getByRole('button', { name: 'Next', exact: true }).click();
  const snapshot = async (step, suffix = '') => {
    await expect(page.locator(`.event-step-section:not([hidden])`)).toHaveCount(1);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await capture(page, `wizard-${step}${suffix}-390`);
  };
  await page.getByRole('button', { name: 'Birthday', exact: true }).click();
  await snapshot(1);
  await next();
  const title = page.locator('#event-title');
  await expect(title).not.toHaveAttribute('aria-invalid', 'true');
  await snapshot(2);
  await next();
  await expect(title).toBeFocused();
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await snapshot(2, '-error');
  await title.fill('Sokha’s celebration');
  await expect(title).not.toHaveAttribute('aria-invalid', 'true');
  await page.locator('#event-hostName').fill('Sokha');
  await page.locator('#event-photo-input').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: cover });
  await snapshot(2, '-corrected');
  await next();
  await snapshot(3);
  await next();
  await expect(page.locator('#event-eventDate')).toBeFocused();
  await snapshot(3, '-error');
  await page.locator('#event-eventDate').fill('2027-01-05');
  await page.locator('#event-eventTime').fill('17:30');
  await page.locator('#event-venueName').fill('Garden House');
  await next();
  await page.getByRole('button', { name: /^(Select|Selected) Event Essential$/ }).click();
  await snapshot(4);
  await next();
  await snapshot(5);
  await expect(page.getByRole('button', { name: 'Edit event details' })).toBeVisible();
});

test('event overview opens a filtered response ledger and mobile tools restore focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await modernizationFixtures(page);
  await signatureFixtures(page);
  await page.goto('/app/events/101');
  await expect(page.locator('.kp-chart-canvas svg')).toBeVisible();
  await capture(page, 'overview-390');
  if (stage === 'before') return;
  await page.locator('.overview-response-legend').getByRole('link', { name: 'Awaiting reply' }).click();
  await expect(page).toHaveURL(/rsvp\?status=PENDING$/);
  await expect(page.locator('.rsvp-select')).toHaveValue('PENDING');
  await expect(page.locator('.kp-chart')).toHaveCount(0);
  const tools = page.getByRole('button', { name: 'Toggle modules menu' });
  await tools.click();
  await expect(page.getByRole('dialog', { name: 'Event navigation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tools).toBeFocused();
});

test('records comparable rendered copy for ordinary workflow states', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await modernizationFixtures(page);
  await signatureFixtures(page);
  const results = [];
  for (const route of ['', 'guests', 'rsvp', 'check-in', 'budget', 'reports']) {
    await page.goto(`/app/events/101/${route}`);
    await expect(page.locator('#event-module-content h1').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('main[aria-busy=true]')).toHaveCount(0);
    await capture(page, `${route || 'overview'}-1440`);
    const blocks = await page.locator('#event-module-content :is(p, .workspace-muted)').evaluateAll(nodes => nodes
      .filter(node => node.getClientRects().length && node.innerText?.trim() && !node.querySelector('p'))
      .map(node => node.innerText.trim()));
    results.push({ route: route || 'overview', paragraphCount: blocks.length, characters: blocks.join('').length, blocks });
  }
  await writeFile(`${directory}${stage}-rendered-copy.json`, JSON.stringify(results, null, 2));
});

test('reads the supported owner and account routes through isolated fixtures', async ({ page }) => {
  test.setTimeout(160000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await installUxFixtures(page);
  const pages = ['','invitation','tickets/design','settings','team','analytics','preview','guests','rsvp','gifts',
    'budget','seating','check-in','reports','delivery','media','qr','wishes','assistant'].map(route => `/app/events/101/${route}`);
  const routes = ['/app/events','/app/events/new',...pages,'/app/profile','/app/change-password','/app/notifications',
    '/app/packages','/app/payments','/app/payments/AUDIT','/app/organizations','/app/organizations/11',
    '/app/templates/paid','/templates/browse','/templates/browse/event-essential','/','/templates','/pricing','/contact','/venues'];
  const observed = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const route of routes) {
    const started = performance.now();
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main:visible, [role="main"]:visible').first()).toBeVisible();
    await expect(page.locator('.k-loading-region:visible')).toHaveCount(0, { timeout: 12000 });
    const result = await page.evaluate(() => {
      const page = document.querySelector('main, [role="main"]');
      return { title: page?.querySelector('h1, h2, [role="heading"]')?.textContent?.trim() || null,
        overflow: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    observed.push({ route, reached: new URL(page.url()).pathname, readyMs: Math.round(performance.now() - started), ...result });
  }
  await mkdir(directory, { recursive: true });
  await writeFile(`${directory}${stage}-route-smoke.json`, JSON.stringify({ observed, errors }, null, 2));
  expect(errors).toEqual([]);
});

test('Event Essential previews unsaved title edits in its existing renderer', async ({ page }) => {
  test.skip(stage === 'before', 'Event Essential inline preview is part of this update');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await installUxFixtures(page);
  await page.goto('/app/events/101/invitation?mode=guided');
  await expect(page).toHaveURL(/invitation$/);
  await page.locator('#event-title').fill('A new title in the live preview');
  const frame = page.frameLocator('.essential-live-preview iframe');
  await expect(frame.getByRole('heading', { name: 'A new title in the live preview', exact: true })).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await capture(page, 'essential-en-light-1440');
});

test('attendance date controls fit a phone and preserve the event totals', async ({ page }) => {
  await signatureFixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/events/101/analytics');
  const totals = page.getByRole('heading', { name: 'Current event totals' });
  await expect(totals).toBeInViewport();
  const form = page.getByRole('form', { name: 'Date range' });
  const from = form.getByLabel('From', { exact: true });
  const to = form.getByLabel('To', { exact: true });
  const apply = form.getByRole('button', { name: 'Apply dates' });
  await from.fill('2026-11-28');
  await to.fill('2026-11-20');
  await apply.click();
  await expect(from).toBeFocused();
  await expect(from).toHaveAccessibleDescription('Start date cannot be after end date.');
  await to.fill('2026-11-30');
  await expect(from).not.toHaveAttribute('aria-invalid', 'true');
  await apply.click();
  await expect(page.getByText(/2026-11-28 – 2026-11-30/)).toBeVisible();
  await expect(totals).toBeInViewport();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    if (width === 320) {
      expect((await from.boundingBox()).width).toBeGreaterThan(200);
      expect((await to.boundingBox()).width).toBeGreaterThan(200);
    }
  }
  const scan = await new AxeBuilder({ page }).include('.attendance-analytics').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(scan.violations.map(violation => violation.id)).toEqual([]);
});
