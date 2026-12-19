import { mkdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { phase9Fixtures } from './support/phase9Fixtures';
import { installAdminV8Fixtures } from './support/adminPwaFixtures';
import { assertRouteContract, installRouteContractFixtures, routeContracts } from './support/batch12RouteContracts';
import { EVENT_MODULES } from '../../src/features/events/workspace/eventRoutes';

const widths = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920];
const evidence = '../../docs/qa/evidence/ui-upgrade';
const adminOrigin = 'http://127.0.0.1:4174';

async function capture(page, name) {
  await mkdir(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${evidence}/${name}.jpg`, type: 'jpeg', quality: 84, animations: 'disabled' });
}

async function noOverflow(page, width) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `page width at ${width}px`).toBeLessThanOrEqual(width + 1);
}

test('workspace header keeps controls, centered title and event identity across routes and widths', async ({ page }, info) => {
  await phase9Fixtures(page);
  await page.route('**/api/v1/invitations/102/access', route => route.fulfill({ json: { data: { owner: true } } }));
  await page.route('**/api/v1/invitations/101/dashboard**', route => route.fulfill({ json: { data: { totalGuests: 24, attending: 12, pending: 12 } } }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/app/events/101');
  const header = page.locator('.host-header-container--event');
  const title = header.locator('.host-event-title');
  await expect(page.locator('.overview-metrics')).toContainText('24');
  await expect(title).toHaveText('Celestial celebration');
  await expect(header.locator('.host-nav-links, .host-hamburger-btn')).toHaveCount(0);
  await expect(header.getByRole('link', { name: 'Notifications' })).toBeVisible();
  await expect(header.getByRole('switch')).toBeVisible();
  await expect(header.getByRole('button', { name: 'Find a page or event' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Audit Host' })).toBeVisible();
  await header.getByRole('button', { name: 'Switch to dark mode' }).click();
  const themeColor = page.locator('meta[name="theme-color"]');
  await expect(themeColor).toHaveAttribute('content', '#090909');

  if (info.project.name === 'desktop-chromium') {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await noOverflow(page, width);
      const logo = await header.locator('.host-logo-box').boundingBox();
      const actions = await header.locator('.host-user-actions').boundingBox();
      expect(logo.x + logo.width).toBeLessThan(actions.x);
      expect(actions.x + actions.width).toBeLessThanOrEqual(width);
      if (width >= 768) {
        const center = await title.boundingBox();
        expect(Math.abs(center.x + center.width / 2 - width / 2)).toBeLessThan(1.5);
        expect(center.x + center.width).toBeLessThan(actions.x);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await new AxeBuilder({ page }).include('.host-header-wrapper').analyze()).violations).toEqual([]);
    await capture(page, 'workspace-after-dark-1440');
    await page.setViewportSize({ width: 390, height: 844 });
    await header.getByRole('switch').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'km');
    await capture(page, 'workspace-after-kh-dark-390');
    await header.getByRole('switch').click();
  }

  await page.getByRole('link', { name: 'Guests', exact: true }).first().click();
  await expect(page).toHaveURL(/\/101\/guests$/);
  await expect(title).toHaveText('Celestial celebration');
  await page.getByRole('button', { name: 'Find a page or event' }).click();
  await page.getByRole('combobox', { name: 'Find a page or event' }).fill('Digital Yes celebration');
  await page.getByRole('option', { name: 'Digital Yes celebration', exact: true }).click();
  await expect(page).toHaveURL(/\/102$/);
  await expect(title).toHaveText('Digital Yes celebration');
  await page.goBack();
  await expect(title).toHaveText('Celestial celebration');
  await page.goForward();
  await expect(title).toHaveText('Digital Yes celebration');
  await page.reload();
  await expect(title).toHaveText('Digital Yes celebration');
  await expect(themeColor).toHaveAttribute('content', '#090909');
  await page.goto('/app/events');
  await expect(page.locator('.host-nav-links')).toHaveCount(1);
  await expect(header).toHaveCount(0);
});

test('direct event routes render the appropriate chrome before event data arrives', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium', 'The route contract is independent of viewport');
  test.setTimeout(90000);
  await phase9Fixtures(page);
  const expected = {
    invitation: 'studio', 'tickets/design': 'ticket', guests: 'guests', rsvp: 'rsvp', seating: 'seating',
    budget: 'budget', gifts: 'budget', 'check-in': 'table', delivery: 'table', reports: 'analytics',
    analytics: 'analytics', media: 'gallery', qr: 'qr', preview: 'preview', wishes: 'list',
  };
  for (const module of EVENT_MODULES) {
    let release;
    await page.route('**/api/v1/invitations/101', async route => {
      await new Promise(resolve => { release = resolve; });
      await route.fallback();
    }, { times: 1 });
    await page.goto(`/app/events/101/${module}`, { waitUntil: 'domcontentloaded' });
    const pending = page.locator('.event-workspace [data-loading-layout]');
    await expect.poll(() => Boolean(release)).toBe(true);
    await expect(pending).toHaveAttribute('data-loading-layout', expected[module] ?? 'form');
    await expect(page.locator('.host-nav-links')).toHaveCount(0);
    if (module !== 'invitation' && module !== 'preview') {
      await expect(page.locator('.host-header-container--event')).toBeVisible();
      await expect(page.locator('.host-event-title')).toHaveCount(0);
    }
    if (module === 'guests') await capture(page, 'workspace-guests-loading-light-1280');
    release();
  }
});

test('homepage shares its dark canvas and keeps the invitation artwork through theme changes', async ({ page }, info) => {
  await phase9Fixtures(page, { preservePreferences: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const landing = page.locator('.kp-landing');
  const artwork = page.locator('.public-demo-first-page');
  await expect(artwork).toBeVisible();
  const readArtwork = stage => stage.evaluate(node => ({
    template: node.dataset.templateCanonical,
    renderer: node.dataset.rendererBacked,
    canvas: getComputedStyle(node.querySelector('.kp-first-page-canvas')).backgroundColor,
  }));
  const coverBefore = await readArtwork(artwork);
  expect(coverBefore.template).toBeTruthy();
  expect(coverBefore.renderer).toBe('true');
  const silkPaper = page.locator('.kp-mini-invitation');
  const paperBefore = await silkPaper.evaluate(node => getComputedStyle(node).backgroundColor);
  const themeToggle = page.locator('.kp-header .app-theme-toggle:visible');
  await themeToggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await expect(page.locator('.kp-header')).not.toHaveClass(/kp-header--scrolled/);
  const backdrops = await page.locator('.kp-header, .kp-landing, .kp-hero-band').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).backgroundColor));
  expect(backdrops).toEqual(['rgb(16, 27, 23)', 'rgb(16, 27, 23)', 'rgb(16, 27, 23)']);
  expect(await readArtwork(artwork)).toEqual(coverBefore);
  await expect(silkPaper).toHaveCSS('background-color', paperBefore);
  if (info.project.name === 'desktop-chromium') {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await noOverflow(page, width);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await new AxeBuilder({ page }).include('.kp-header').include('.kp-hero-copy').analyze()).violations).toEqual([]);
    await capture(page, 'home-after-dark-1440');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('button', { name: 'Help · Open support chat' }).click();
    await expect(page.getByRole('region', { name: 'Help & Support' })).toHaveCSS('background-color', 'rgb(38, 58, 48)');
    await capture(page, 'home-after-dark-conversion-1440');
    await page.keyboard.press('Escape');
    await page.evaluate(() => scrollTo(0, 0));
    await page.setViewportSize({ width: 390, height: 844 });
    await capture(page, 'home-after-dark-390');
    await themeToggle.click();
    await capture(page, 'home-after-light-390');
    await themeToggle.click();
  }
  await page.reload();
  await expect(landing).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
});

test('SILK OS uses its own System preference and updates standalone theme color', async ({ page }, info) => {
  await installAdminV8Fixtures(page, { lang: 'en' });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto(`${adminOrigin}/dashboard`);
  const main = page.locator('#admin-main');
  await expect(main.getByRole('heading', { name: 'Action Center' })).toBeVisible();
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F5F6F7');
  await page.getByRole('button', { name: 'Display preferences' }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Display and accessibility' });
  await dialog.getByLabel('Appearance').selectOption('system');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0D0F11');
  expect((await new AxeBuilder({ page }).include('dialog[open]').analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  if (info.project.name === 'desktop-chromium') {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await noOverflow(page, width);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await capture(page, 'admin-dashboard-dark-1440');
    await page.setViewportSize({ width: 390, height: 844 });
    await capture(page, 'admin-dashboard-dark-390');
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F5F6F7');
});

test('SILK OS reserves Creative Studio geometry during a delayed editor import', async ({ page }, info) => {
  const contract = routeContracts.find(row => row.group === 'admin-template-create');
  const state = await installRouteContractFixtures(page, contract);
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let release;
  const pendingImport = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/CreativeStudio-*.js', async route => {
    await pendingImport;
    await route.continue();
  });
  try {
    await page.goto(`${adminOrigin}/templates/new`, { waitUntil: 'domcontentloaded' });
    const skeleton = page.locator('[data-loading-layout="studio"]');
    await expect(skeleton.getByRole('status')).toContainText('Opening Creative Studio');
    await expect(skeleton.locator('.admin-skeleton-studio-canvas')).toBeVisible();
    const mobile = info.project.name === 'mobile-chromium';
    const width = mobile ? 390 : 1440;
    await page.setViewportSize({ width, height: 900 });
    await noOverflow(page, width);
    expect((await new AxeBuilder({ page }).include('[data-loading-layout="studio"]').analyze()).violations).toEqual([]);
    await capture(page, `admin-studio-loading-dark-${width}`);
  } finally {
    release();
  }
  await assertRouteContract(page, contract, state);
  expect(state.errors).toEqual([]);
  await expect(page.locator('[data-loading-layout="studio"]')).toHaveCount(0);
});
