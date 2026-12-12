import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { installBatch11Admin, studioDraft } from './support/batch11AdminFixtures.js';
import { phase8Fixtures } from './support/phase8Fixtures.js';

const admin = 'http://127.0.0.1:4174';
const widths = [320, 375, 390, 430, 768, 1024, 1440];
async function axe(page, info, name) {
  await page.evaluate(() => document.fonts.ready);
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  await info.attach(name, { body: JSON.stringify(result.violations, null, 2), contentType: 'application/json' });
  expect(result.violations.filter(v => ['critical', 'serious'].includes(v.impact))).toEqual([]);
}

test('invitation font library works by keyboard on a short viewport', async ({ page }, info) => {
  test.slow();
  await installBatch11Admin(page);
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto(`${admin}/templates/30`);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  const typography = page.getByRole('button', { name: 'Fonts', exact: true });
  await typography.focus();
  await page.keyboard.press('Enter');
  const library = page.getByRole('complementary', { name: 'Design library' });
  const category = library.getByRole('combobox', { name: 'Font category' });
  await expect(category).toBeVisible();
  await category.selectOption({ index: 0 });
  const option = library.locator('.cs-font-card[aria-pressed="false"]').first();
  await option.focus();
  await page.keyboard.press('Enter');
  await expect(library.locator('.cs-font-card[aria-pressed="true"]')).toBeVisible();
  await expect(typography).toHaveAttribute('aria-pressed', 'true');
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  await page.screenshot({ path: info.outputPath('invitation-font-library-390.png') });
});

test('Studio draft save and reload preserve authored fields and immutable catalog identity', async ({ page }, info) => {
  test.slow();
  await installBatch11Admin(page);
  const original = { id: 30, code: 'event-essential', name: 'Batch12 authored template', category: 'MINIMALIST', status: 'ACTIVE' };
  let fixture = studioDraft(original);
  fixture.document.theme.accent = '#355347';
  fixture.document.components[0].style = { align: 'center', font: 'serif' };
  const authoredDocument = fixture.document;
  const saves = [];
  await page.route('**/api/v1/admin/templates/creative/30', async route => {
    if (route.request().method() === 'PUT') {
      const body = route.request().postDataJSON();
      saves.push(body);
      fixture = { ...fixture, draftName: body.name, document: body.document, revision: fixture.revision + 1 };
    }
    await route.fulfill({ json: { data: fixture } });
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${admin}/templates/30`);
  const title = page.getByRole('textbox', { name: 'Template name' });
  await expect(title).toHaveValue(original.name);
  await title.fill('Edited Batch12 template');
  const save = page.getByRole('button', { name: 'Save draft', exact: true });
  // Verify the autosave before checking an explicit save on the reloaded draft.
  await expect.poll(() => saves.length).toBe(1);
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  expect(saves[0]).toEqual({ name: 'Edited Batch12 template', document: authoredDocument, revision: 1 });
  await page.reload();
  await expect(title).toHaveValue('Edited Batch12 template');
  await expect(page.getByRole('heading', { name: 'Edited Batch12 template', exact: true })).toBeAttached();
  await save.click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1]).toEqual({ ...saves[0], revision: 2 });
  expect(fixture.template.code).toBe('event-essential');
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(save).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
  await page.screenshot({ path: info.outputPath('template-roundtrip.png') });
});

test('Studio Back warns before discarding authored changes', async ({ page }) => {
  test.slow();
  await installBatch11Admin(page);
  await page.route('**/api/v1/admin/templates/creative/30', route => route.request().method() === 'GET'
    ? route.fallback() : route.fulfill({ status: 503, json: { message: 'Fictional temporary outage' } }));
  await page.goto(`${admin}/templates/30`);
  const title = page.getByRole('textbox', { name: 'Template name' });
  await expect(title).toHaveValue('Batch 11 fixture template');
  await title.fill('Unsaved fictional edit');
  const back = page.getByRole('button', { name: 'Back to templates' });
  await back.click();
  const confirmation = page.getByRole('dialog', { name: 'Unsaved Studio edits' });
  await expect(confirmation).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(confirmation).not.toBeVisible();
  await expect(page).toHaveURL(`${admin}/templates/30`);
  await expect(title).toHaveValue('Unsaved fictional edit');
  await back.click();
  await confirmation.getByRole('button', { name: 'Leave Studio' }).click();
  await expect(page).toHaveURL(`${admin}/templates`);
});

test('failed Studio load blocks overwrite and retry recovers', async ({ page }) => {
  await installBatch11Admin(page);
  let failed = true, writes = 0;
  await page.route('**/api/v1/admin/templates/creative/30', async route => {
    if (route.request().method() !== 'GET') writes++;
    return failed ? route.fulfill({ status: 503, json: { message: 'Fictional temporary outage' } }) : route.fallback();
  });
  await page.goto(`${admin}/templates/30`);
  await expect(page.getByRole('alert')).toHaveText('Creative Studio could not load.');
  await expect(page.getByRole('button', { name: 'Save draft', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0);
  expect(writes).toBe(0);
  failed = false;
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Template name' })).toHaveValue('Batch 11 fixture template');
  await expect(page.getByRole('button', { name: 'Save draft', exact: true })).toBeEnabled();
  expect(writes).toBe(0);
});

test('package dialog traps and restores focus, switches work by keyboard, bilingual responsive axe', async ({ page }, info) => {
  test.slow();
  await installBatch11Admin(page);
  await page.goto(`${admin}/packages`);
  const opener = page.getByRole('button', { name: /New Package/ });
  await opener.click();
  let dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel(/Package Name/i)).toBeVisible();
  await dialog.getByRole('button').first().focus(); await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Tab');
  expect(await dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
  await dialog.getByRole('button', { name: /Quotas/ }).click();
  await expect(dialog.locator('input[id^=package-max]')).toHaveCount(4);
  await axe(page, info, 'package-quotas-axe');
  await dialog.getByRole('button', { name: /Features/ }).click();
  const toggle = dialog.getByRole('switch').first(); await toggle.focus();
  const before = await toggle.getAttribute('aria-checked'); await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
  await page.keyboard.press('Enter'); await expect(toggle).toHaveAttribute('aria-checked', before);
  await axe(page, info, 'package-features-axe');
  await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(opener).toBeFocused();
  for (const [lang, theme] of [['en','light'], ['km','light'], ['en','dark'], ['km','dark']]) {
    await page.evaluate(({lang,theme}) => { localStorage.setItem('koupreng.admin.lang', lang); localStorage.setItem('theme', theme); }, {lang,theme}); await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.locator('button').filter({ hasText: /New Package|\+ / }).first().click();
    dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(dialog.getByRole('button').first()).toBeInViewport();
      if (info.project.name === 'batch12-chromium') await page.screenshot({ path: info.outputPath(`package-${lang}-${theme}-${width}.png`), fullPage: true });
    }
    await axe(page, info, `package-basic-${lang}-${theme}-axe`);
    await page.screenshot({ path: info.outputPath(`package-${lang}-${theme}.png`), fullPage: true });
    await page.keyboard.press('Escape');
  }
});

for (const lang of ['en', 'km']) {
  test(`public wedding opens with reduced motion and responsive content (${lang})`, async ({ page }, info) => {
    test.setTimeout(120000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await phase8Fixtures(page, { lang });
    await page.goto('/i/review-celestial');
    const open = page.locator('.kc-opening__cta-button');
    await expect(open).toBeVisible({ timeout: 15000 });
    await open.click();
    await expect(page.locator('.kc-shell').first()).toBeVisible();
    await expect(page.locator('h1').first()).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await axe(page, info, `wedding-${lang}-axe`);
    await page.screenshot({ path: info.outputPath(`wedding-${lang}.png`), fullPage: true });
    expect(errors).toEqual([]);
  });
}
