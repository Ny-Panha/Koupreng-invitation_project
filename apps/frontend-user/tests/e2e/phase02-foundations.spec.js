import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { routeContracts, installRouteContractFixtures, assertRouteContract } from './support/batch12RouteContracts.js';
import { phase8Fixtures } from './support/phase8Fixtures.js';

const admin = process.env.PLAYWRIGHT_ADMIN_URL || 'http://127.0.0.1:4174';
const pageErrors = new WeakMap();
test.beforeEach(({ page }) => {
  pageErrors.set(page, []);
  page.on('pageerror', error => pageErrors.get(page).push(error.message));
});
test.afterEach(({ page }) => expect(pageErrors.get(page), 'No browser JavaScript errors').toEqual([]));
async function open(page, group, { lang = 'en', application } = {}) {
  const contract = routeContracts.find(row => row.group === group && (!application || row.application === application));
  const state = await installRouteContractFixtures(page, contract, { lang });
  if (group === 'admin-template-edit') {
    const template = { id: 30, code: 'event-essential', name: 'Batch 11 fixture template', status: 'ACTIVE' };
    const document = {
      schemaVersion: 1, rendererMode: 'creative', theme: {}, opening: { enabled: false },
      components: [{ id: 'fixture-cover', type: 'HERO_COVER', props: { text: 'Preview celebration' } }],
    };
    await page.route('**/api/v1/admin/templates/creative/30', route => route.fulfill({
      json: { data: { template, document, draftName: template.name, revision: 1, editable: true } },
    }));
  }
  await page.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname)
    ? route.fallback() : route.request().resourceType() === 'stylesheet'
      ? route.fulfill({ body: '', contentType: 'text/css' }) : route.abort());
  await page.goto((contract.application === 'frontend-admin' ? admin : '') + contract.concreteUrl);
  return state;
}
async function contrast(page, selectors) {
  let builder = new AxeBuilder({ page }).withRules(['color-contrast']);
  for (const selector of selectors) builder = builder.include(selector);
  expect((await builder.analyze()).violations).toEqual([]);
  const samples = await page.locator('.guest-note summary, .customer-directory-summary dt, .admin-current-account-badge, .admin-login-footer').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length).map(node => {
    const foreground = getComputedStyle(node).color;
    let surface = node, background;
    while (surface) {
      background = getComputedStyle(surface).backgroundColor;
      if (background !== 'transparent' && background !== 'rgba(0, 0, 0, 0)') break;
      surface = surface.parentElement;
    }
    return { selector: node.className || node.tagName, text: node.textContent.trim(), foreground, background };
  }));
  await test.info().attach('contrast-computed-styles', { body: JSON.stringify(samples, null, 2), contentType: 'application/json' });
}

test('AU-001 mobile Studio exposes the entire preview and reachable editing sections', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'admin-template-edit');
  await expect(page.getByRole('textbox', { name: 'Template name' })).toHaveValue('Batch 11 fixture template');
  await page.getByRole('button', { name: 'Guest', exact: true }).click();
  const bounds = await page.locator('main').boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(391);
  await expect(page.locator('.cs-paper')).toBeInViewport({ ratio: 0.95 });
  await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Preview celebration', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('studio-mobile-preview.png') });
});

test('AU-002 mobile catalog preview link retains its accessible name', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'admin-template-edit');
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const link = page.getByRole('link', { name: 'Open catalog preview', exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', /\/templates\/event-essential$/);
  const scan = await new AxeBuilder({ page }).withRules(['link-name']).analyze();
  expect(scan.violations).toEqual([]);
});

test('AU-003 desktop resize works by keyboard and simple pointer controls', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, 'admin-template-edit');
  const separator = page.getByRole('separator', { name: 'Design library width', exact: true });
  const controls = page.getByRole('group', { name: 'Design library width', exact: true });
  await expect(separator).toBeVisible();
  const width = async () => Number(await separator.getAttribute('aria-valuenow'));
  const initial = await width();
  await separator.focus();
  await expect(separator).toHaveCSS('outline-style', 'solid');
  await separator.press('ArrowRight');
  expect(await width()).toBe(initial + 8);
  const widen = controls.getByRole('button', { name: 'Widen panel', exact: true });
  if (info.project.use.hasTouch) await widen.tap();
  else await widen.click();
  expect(await width()).toBe(initial + 32);
  await separator.press('End');
  await expect(separator).toHaveAttribute('aria-valuenow', await separator.getAttribute('aria-valuemax'));
  await separator.press('Home');
  await expect(separator).toHaveAttribute('aria-valuenow', await separator.getAttribute('aria-valuemin'));
  const box = await separator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  expect(await width()).toBeGreaterThan(initial);
  await page.setViewportSize({ width: 1024, height: 844 });
  await expect(page.locator('.cs-paper')).toBeInViewport({ ratio: 0.95 });
});

test('AU-004 guest notes meet normal text contrast', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'guests');
  await expect(page.locator('.guest-note summary').first()).toBeVisible();
  await contrast(page, ['.guest-note']);
});

test('AU-005 admin account totals and current-account badge meet contrast', async ({ page }) => {
  await open(page, 'admin-users');
  await expect(page.getByText('You', { exact: true })).toBeVisible();
  await expect(page.locator('.customer-directory-summary dt').first()).toBeVisible();
  await contrast(page, ['.customer-directory-summary dt', '.admin-current-account-badge']);
});

test('AU-006 dark administrative login footer meets contrast', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => { if (location.origin !== 'null') localStorage.setItem('theme', 'dark'); });
  await open(page, 'auth-login', { application: 'frontend-admin' });
  await expect(page.locator('.admin-login-footer')).toBeVisible();
  await contrast(page, ['.admin-login-footer']);
});

test('responsive Studio retains edits, preview viewport and all sections across widths', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'admin-template-edit');
  const name = page.getByRole('textbox', { name: 'Template name' });
  await name.fill('Phone edits remain');
  const widths = [320, 360, 375, 390, 414, 430, 599, 600, 601, 767, 768, 769, 820, 1023, 1024, 1025, 1280, 1440];
  const panes = page.getByRole('group', { name: 'Workspace panes' });
  const stages = page.getByRole('group', { name: 'Invitation stages' });
  const paper = page.locator('.cs-paper');
  const iframe = page.locator('iframe[title="Live invitation preview"]');
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    if (await panes.isVisible()) await panes.getByRole('button', { name: 'Canvas', exact: true }).click();
    await expect(iframe).toHaveCount(1);
    await paper.scrollIntoViewIfNeeded();
    await expect(paper).toBeInViewport({ ratio: 0.95 });
    const box = await paper.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(name).toHaveValue('Phone edits remain');
    for (const stage of [/Cover/, /Opening Animation/, /Invitation Content/]) {
      await expect(stages.getByRole('button', { name: stage })).toBeVisible();
    }
    if (await panes.isVisible()) await panes.getByRole('button', { name: 'Library', exact: true }).click();
    const tools = page.getByRole('navigation', { name: 'Creative Studio panels' });
    for (const section of ['Components', 'Layers', 'Fonts', 'Motion', 'Settings']) {
      await expect(tools.getByRole('button', { name: section, exact: true })).toBeVisible();
    }
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await panes.getByRole('button', { name: 'Canvas', exact: true }).click();
  await paper.scrollIntoViewIfNeeded();
  await expect(paper).toBeInViewport({ ratio: 0.95 });
  await page.screenshot({ path: info.outputPath('studio-landscape.png') });
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [device, width] of [['mobile', 390], ['tablet', 768], ['desktop', 1200]]) {
    await page.getByRole('combobox', { name: 'Device', exact: true }).selectOption(device);
    await expect.poll(() => iframe.contentFrame().locator('html').evaluate(() => innerWidth)).toBe(width);
    await expect(paper).toBeInViewport({ ratio: 0.95 });
  }
  await page.screenshot({ path: info.outputPath('studio-desktop.png') });
});

test('normal-motion invitation opens with a real pointer action', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await phase8Fixtures(page);
  await page.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.fallback() : route.abort());
  await page.goto('/i/review-celestial');
  const control = page.locator('.kc-opening__button');
  await expect(control).toBeVisible(); await expect(control).toBeEnabled();
  await expect.poll(() => control.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button') === element;
  })).toBe(true);
  const box = await control.boundingBox();
  if (info.project.use.hasTouch) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('.kc-opening')).toBeHidden();
  await expect(page.locator('.kc-shell').first()).toBeVisible();
  await page.reload();
  await control.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.kc-opening')).toBeHidden();
  await expect(page.locator('.kc-shell').first()).toBeVisible();
});

for (const group of ['events', 'create-event', 'invitation', 'checkout', 'admin-template-edit', 'admin-dashboard']) {
  test(`Khmer route contract uses the active controls: ${group}`, async ({ page }) => {
    const contract = routeContracts.find(row => row.group === group);
    const state = await open(page, group, { lang: 'km' });
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await assertRouteContract(page, contract, state);
      expect(state.unexpected).toEqual([]);
      expect(state.writes).toEqual([]);
    }
  });
}

for (const lang of ['en', 'km']) test(`Studio and contrast roles remain usable in ${lang} and dark mode`, async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'admin-template-edit', { lang });
  const theme = page.getByRole('button', { name: lang === 'en' ? 'Toggle workspace theme' : 'ប្ដូរពណ៌ផ្ទៃការងារ', exact: true });
  if (await theme.getAttribute('aria-pressed') !== 'true') await theme.click();
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  const preview = page.getByRole('button', { name: lang === 'en' ? 'Guest' : 'មើលជាភ្ញៀវ', exact: true });
  if (info.project.use.hasTouch) await preview.tap(); else await preview.click();
  await expect(page.locator('.cs-paper')).toBeInViewport({ ratio: .95 });
  const panes = page.getByRole('group', { name: lang === 'en' ? 'Workspace panes' : 'ផ្ទាំងការងារ' });
  await panes.getByRole('button', { name: lang === 'en' ? 'Library' : 'បណ្ណាល័យ', exact: true }).click();
  await page.getByRole('button', { name: lang === 'en' ? 'Settings' : 'ការកំណត់', exact: true }).click();
  await expect(page.getByRole('link', { name: lang === 'en' ? 'Open catalog preview' : 'បើកមើលគំរូក្នុងបញ្ជី', exact: true })).toBeVisible();
  const stages = page.getByRole('group', { name: lang === 'en' ? 'Invitation stages' : 'ដំណាក់កាលសំបុត្រ' });
  for (const stage of await stages.getByRole('button').all()) await expect(stage).toBeVisible();
  await page.screenshot({ path: info.outputPath(`studio-edit-${lang}.png`) });
  await open(page, 'admin-users', { lang });
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await expect(page.locator('.admin-current-account-badge')).toBeVisible();
  await contrast(page, ['.customer-directory-summary dt', '.admin-current-account-badge']);
  await open(page, 'guests', { lang });
  await page.evaluate(() => document.documentElement.dataset.colorMode = 'dark');
  await expect(page.locator('.guest-note summary').first()).toBeVisible();
  await contrast(page, ['.guest-note']);
});
