import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { fixtures } from './support/studioFixtures';
import { installUxFixtures } from './support/uxFixtures';

const baseline = process.env.V47_BASELINE === '1';
const output = process.env.V47_CAPTURE_PATH || '../../output/modernization-v47/workflows';
const event = '/app/events/101';
const widths = [[320, 800], [375, 812], [390, 844], [430, 932], [667, 375], [768, 1024], [1024, 900], [1440, 1000], [1920, 1080]];
const tags = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

async function openLibrary(page) {
  await page.goto(`${event}/invitation`);
  await page.getByRole('button', { name: /^(Change template|ប្ដូរគំរូ):/ }).click();
  await expect(page.locator('.tc-grid')).toBeVisible();
  return page.locator('.tc-modal');
}

test('captures changed workflows and checks their responsive, bilingual and theme behavior', async ({ browser }) => {
  test.setTimeout(360000);
  await mkdir(output, { recursive: true });
  const results = [], captures = [], scans = [], errors = [];
  for (const lang of ['en', 'km']) for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ timezoneId: 'Asia/Phnom_Penh', reducedMotion: theme === 'dark' ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await fixtures(page, lang);
    await page.addInitScript(theme => localStorage.setItem('koupreng.colorMode', theme), theme);
    const inspect = async (surface, route, selector, fixture) => {
      const locator = page.locator(selector);
      await expect(locator).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-color-mode', theme);
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of widths) {
        if (baseline && width !== 390 && width !== 1440) continue;
        await page.setViewportSize({ width, height });
        const overflow = await locator.evaluate(node => document.documentElement.scrollWidth > innerWidth + 1 || node.scrollWidth > node.clientWidth + 1);
        results.push({ surface, lang, theme, width, height, overflow });
        if (width !== 390 && width !== 1440) continue;
        if (surface === 'wrong-event-ticket') await locator.evaluate(node => node.scrollIntoView({ behavior: 'instant', block: 'center' }));
        if (surface === 'rsvp-missing-data') await locator.evaluate(node => node.scrollIntoView({ behavior: 'instant', block: 'nearest' }));
        const file = `${surface}-${lang}-${theme}-${width}.png`;
        const bytes = await page.screenshot({ path: `${output}/${file}`, animations: 'disabled' });
        captures.push({ file, surface, route, fixture, lang, theme, viewport: { width, height }, pixels: { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }, capturedAt: new Date().toISOString() });
        if (!baseline && width === 390) {
          const axe = await new AxeBuilder({ page }).include(selector).withTags(tags).analyze();
          scans.push({ surface, lang, theme, violations: axe.violations });
        }
      }
    };

    await page.setViewportSize({ width: 390, height: 844 });
    const library = await openLibrary(page);
    const disclosure = library.locator('details');
    await disclosure.locator('summary').click();
    await disclosure.locator('.tc-filters button').nth(1).click();
    await disclosure.locator('summary').click();
    if (!baseline) await expect(disclosure.locator('.tc-filter-count')).toBeVisible();
    await inspect('library-filter', `${event}/invitation`, '.tc-modal', 'Existing Studio catalog with one active category');
    if (!baseline) {
      await library.locator('.tc-reset').click();
      await expect(library.getByRole('searchbox')).toBeFocused();
    }

    await page.addInitScript(() => {
      if (!sessionStorage.getItem('koupreng.onboarding.7')) {
        sessionStorage.setItem('koupreng.onboarding.7', JSON.stringify({
          type: 'BIRTHDAY', currentStep: 5, templateId: 30, language: 'EN',
          form: { title: 'Sokha turns thirty', hostName: 'Sokha', eventDate: '2026-12-20', eventTime: '17:30', venueName: 'Garden House' },
        }));
      }
    });
    await page.goto('/app/events/new');
    if (!baseline) {
      await expect(page.locator('#step-5-review')).toBeVisible();
      await expect(page.locator('.event-retry-banner > .workspace-button')).toBeInViewport();
    }
    await inspect('wizard-recovery', '/app/events/new', '.event-create', 'Persisted review step with the in-memory cover file absent');
    if (!baseline) {
      await page.locator('.event-retry-banner > .workspace-button').click();
      await expect(page.locator('[name="title"]')).toHaveValue('Sokha turns thirty');
      await expect(page.locator('#event-photo-picker')).toBeFocused();
    }

    await page.route('**/api/v1/invitations/101/check-in/scan', route => route.fulfill({ status: 409, json: { code: 'CHECKIN_WRONG_INVITATION', message: 'Check-in token belongs to a different invitation' } }));
    await page.goto(`${event}/check-in`);
    const scan = page.locator('form.guest-form');
    await scan.locator('textarea').fill('fixture-ticket');
    await scan.locator('button[type="submit"]').click();
    const outcome = page.locator('.checkin-scan-outcome');
    if (!baseline) await expect(outcome).toHaveClass(/wrong_event/);
    await inspect('wrong-event-ticket', `${event}/check-in`, '.checkin-scan-outcome', 'HTTP 409 with CHECKIN_WRONG_INVITATION');

    await page.route('**/api/v1/invitations/101/rsvps', route => route.fulfill({ json: { data: [
      { id: 701, guestId: 501, guestName: 'Sokha', message: 'Wishing you a wonderful celebration.' },
      { id: 702, guestName: 'Sophea', responseStatus: 'MAYBE', attendeeCount: 2 },
    ] } }));
    await page.goto(`${event}/rsvp`);
    const table = page.locator('.rsvp-table');
    await expect(table.getByText('Sokha', { exact: true })).toBeVisible();
    if (!baseline) await expect(table.locator('tbody tr').first().locator('td').nth(2)).toHaveText('—');
    await page.locator('.rsvp-board').scrollIntoViewIfNeeded();
    await inspect('rsvp-missing-data', `${event}/rsvp`, '.rsvp-table', 'One reply without a status or party size and one Maybe reply');
    await context.close();
  }
  await writeFile(`${output}/workflows.json`, JSON.stringify({ baseline, results, captures, scans, errors }, null, 2));
  if (!baseline) {
    expect(results.filter(result => result.overflow)).toEqual([]);
    expect(scans.flatMap(scan => scan.violations)).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('keyboard users can submit a wizard step and recover from a Studio selection failure', async ({ page }) => {
  test.skip(baseline, 'New interaction contract');
  await installUxFixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/events/new');
  await page.getByRole('button', { name: 'Birthday', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const heading = page.getByRole('heading', { name: 'Event essentials' });
  await expect(heading).toBeInViewport();
  expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(64);
  await page.getByLabel(/Event title/).press('Enter');
  await expect(page.getByLabel(/Event title/)).toBeFocused();
  await page.getByLabel(/Event title/).fill('Sokha turns thirty');
  await page.getByLabel(/Celebrant name/).fill('Sokha');
  await page.locator('#event-photo-input').setInputFiles({
    name: 'cover.png', mimeType: 'image/png', buffer: await readFile(new URL('./support/fixtures/ticket-qr.png', import.meta.url)),
  });
  await page.getByLabel(/Celebrant name/).press('Enter');
  await page.getByLabel(/Event date/).fill('2026-12-20');
  await page.getByLabel(/Event time/).fill('17:30');
  await page.getByLabel('Venue', { exact: true }).fill('Garden House');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /^(Select|Selected) Event Essential$/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const review = page.getByRole('heading', { name: 'Review and create your event' });
  await expect(review).toBeInViewport();
  expect((await review.boundingBox()).y).toBeGreaterThanOrEqual(64);
  await page.unrouteAll({ behavior: 'wait' });
  await fixtures(page);
  const library = await openLibrary(page);
  let finishLookup;
  const lookup = new Promise(resolve => { finishLookup = resolve; });
  await page.route('**/api/v1/templates/slug/khmer-celestial', async route => {
    await lookup;
    await route.fulfill({ status: 503, json: { message: 'Fixture design unavailable' } });
  });
  await library.getByRole('button', { name: 'Select', exact: true }).click();
  await library.getByRole('button', { name: 'Use selected design' }).click();
  await expect(library.getByText('Checking design…')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(library).toBeVisible();
  expect(await library.getByRole('button', { name: 'Close modal' }).isDisabled()).toBe(true);
  finishLookup();
  await expect(library.getByRole('alert')).toContainText('This design is unavailable.');
  await page.keyboard.press('Escape');
  await expect(library).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Change template:/ })).toBeFocused();
});

test('operational and account routes request no dashboard chart engine', async ({ page }) => {
  test.setTimeout(120000);
  await fixtures(page);
  const routes = [
    ...['guests', 'rsvp', 'seating', 'check-in', 'tickets/design', 'qr', 'analytics', 'gifts', 'budget', 'reports', 'delivery', 'wishes', 'assistant'].map(path => `${event}/${path}`),
    '/app/payments', '/app/packages', '/app/notifications', '/app/profile', '/app/change-password',
  ];
  const chartRequests = [];
  page.on('request', request => { if (/ChartRenderer|echarts/i.test(new URL(request.url()).pathname)) chartRequests.push(request.url()); });
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page).toHaveURL(url => url.pathname === route);
    expect(chartRequests, route).toEqual([]);
  }
});

test('confirmed attendance stays confirmed when an optional gift fails', async ({ page }) => {
  test.skip(baseline, 'New partial-success interaction');
  await mkdir(output, { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await installUxFixtures(page);
  let scans = 0, giftWrites = 0;
  await page.route('**/api/v1/invitations/101/check-in/scan', route => {
    scans += 1;
    return route.fulfill({ json: { data: { id: 502, guestId: 501, guestName: 'Sokha', checkedInAt: '2026-12-20T10:30:00Z' } } });
  });
  await page.route('**/api/v1/invitations/101/gifts', route => {
    if (route.request().method() !== 'POST') return route.fallback();
    giftWrites += 1;
    return giftWrites === 1
      ? route.fulfill({ status: 503, json: { message: 'Fixture gift write unavailable' } })
      : route.fulfill({ json: { data: { id: 602 } } });
  });
  await page.goto(`${event}/check-in`);
  const form = page.locator('form.guest-form');
  await form.locator('textarea').fill('fixture-ticket');
  await form.getByRole('spinbutton').fill('10');
  await form.locator('button[type="submit"]').click();
  const dialog = page.getByRole('dialog', { name: 'Check-in details' });
  await expect(dialog.getByRole('heading', { name: 'Checked in' })).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('Check the gift ledger before retrying.');
  await expect(dialog.getByRole('spinbutton')).toHaveValue('10');
  const giftSection = dialog.locator('.checkin-gift-section');
  for (const [width, height] of [[320, 800], [390, 844], [667, 375]]) {
    await page.setViewportSize({ width, height });
    const [section, currency] = await Promise.all([giftSection.boundingBox(), dialog.getByRole('button', { name: 'KHR' }).boundingBox()]);
    expect(currency.x + currency.width).toBeLessThanOrEqual(section.x + section.width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${output}/gift-partial-success-en-light-390.png` });
  await dialog.getByRole('button', { name: 'Save gift & finish' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.checkin-scan-outcome')).toContainText('Verified & checked in: Sokha');
  expect(scans).toBe(1);
  expect(giftWrites).toBe(2);
});

test('a cancelled speculative preview stylesheet leaves Studio usable', async ({ page }) => {
  test.skip(baseline, 'New prefetch failure regression');
  await fixtures(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const shellStylesheet = /\/assets\/WeddingSite-[^/]+\.css$/;
  await page.route(shellStylesheet, route => route.request().frame() === page.mainFrame()
    ? route.abort('aborted')
    : route.fallback());
  const cancelled = page.waitForEvent('requestfailed', {
    predicate: request => shellStylesheet.test(new URL(request.url()).pathname) && request.frame() === page.mainFrame(),
  });
  const library = await openLibrary(page);
  await cancelled;
  await expect(library).toBeVisible();
  await library.getByRole('searchbox').fill('celestial');
  await expect(library.locator('.tc-card')).toHaveCount(1);
  expect(errors).toEqual([]);
});
