import { expect, test } from '@playwright/test';
import { fixtures } from './support/studioFixtures.js';
import { installAdminV8Fixtures } from './support/adminPwaFixtures.js';

test('User command search, authorized resume and notification preferences', async ({ page }) => {
  await fixtures(page, 'en', {
    event: { title: 'V9 Wedding', eventDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), status: 'DRAFT' },
    preservePreferences: true,
  });
  await page.goto('/app/events');
  await expect(page.getByRole('heading', { name: 'V9 Wedding' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Review invitation', exact: true })).toHaveAttribute('href', '/app/events/101/invitation');

  const trigger = page.getByRole('button', { name: 'Find a page or event', exact: true });
  await trigger.focus();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', { name: 'Find a page or event' });
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill('V9 Wedding');
  await expect(page.getByRole('option', { name: 'V9 Wedding · Guests' })).toBeVisible();
  await search.fill('V9 Wedding · Guests');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/app\/events\/101\/guests$/);
  await page.getByRole('link', { name: 'My Events', exact: true }).last().click();
  await expect(page.getByRole('link', { name: 'Resume Guests' })).toBeVisible();

  await page.goto('/app/profile');
  const appearance = page.getByLabel('Appearance', { exact: true });
  await appearance.selectOption('system');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  const settings = page.locator('.account-settings-content');
  const defaultTextSize = await settings.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  await page.getByLabel('Text size', { exact: true }).selectOption('large');
  const largeTextSize = await settings.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  expect(largeTextSize).toBeGreaterThan(defaultTextSize);
  await page.getByLabel('Motion', { exact: true }).selectOption('reduce');
  await expect(page.locator('.dash-wrapper')).toHaveAttribute('data-workspace-motion', 'reduce');
  await page.getByRole('link', { name: 'Notification preferences' }).click();
  await expect(page).toHaveURL(/\/app\/notifications\?view=settings$/);
  await expect(page.getByRole('button', { name: 'Channels and device' })).toHaveAttribute('aria-pressed', 'true');
});

test('SILK OS preferences and saved payment filters round-trip', async ({ page }) => {
  await installAdminV8Fixtures(page, { lang: 'en' });
  const origin = 'http://127.0.0.1:4174';
  await page.goto(origin + '/dashboard');
  const queue = page.getByRole('heading', { name: 'Action Center' });
  await expect(queue).toBeVisible();
  await page.getByRole('button', { name: 'Display preferences' }).click();
  const dialog = page.getByRole('dialog', { name: 'Display and accessibility' });
  await dialog.getByLabel('Appearance').selectOption('system');
  await dialog.getByLabel('Text size').selectOption('large');
  await expect(page.locator('.admin-main')).toHaveCSS('font-size', '18px');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.getByRole('link', { name: 'Review payment queue' }).click();
  await expect(page).toHaveURL(/\/payments\?status=REVIEW$/);
  await page.getByRole('button', { name: 'USD', exact: true }).click();
  await page.getByRole('button', { name: 'Save filters', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Apply saved filters' }).click();
  await expect(page.getByLabel('Currency', { exact: true })).toHaveValue('USD');
  await expect(page.locator('.admin-shell')).toHaveAttribute('data-admin-text', 'large');
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await expect(page.getByLabel('Currency', { exact: true })).toHaveValue('');
});
