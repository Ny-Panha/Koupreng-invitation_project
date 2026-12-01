import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { signatureFixtures } from './support/signatureFixtures';
import { fixtures } from './support/studioFixtures';
import { chooseStudioSection } from './support/studioNavigationActions';
import { STUDIO_TABS } from '../../src/features/invitations/studio/studioNavigation';

const output = '../../output/v51-dashboard-audit';

test('dashboard charts use recorded data, keyboard legends, dated stacks and truthful failures', async ({ page }) => {
  test.setTimeout(180000);
  await mkdir(output, { recursive: true });
  await signatureFixtures(page, { lang: 'en' });
  let invalid = false;
  await page.route('**/api/v1/invitations/101/analytics?*', route => {
    const query = new URL(route.request().url()).searchParams;
    const from = query.get('from'), to = query.get('to');
    const days = [];
    for (const date = new Date(from + 'T00:00:00Z'); date.toISOString().slice(0, 10) <= to; date.setUTCDate(date.getUTCDate() + 1)) {
      const index = days.length;
      days.push({ date: date.toISOString().slice(0, 10), guestRecordsCreated: index % 6,
        latestRsvpRecords: index % 5 + 2, attendingRecords: index % 5, declinedRecords: 1, maybeRecords: 1,
        activeCheckInRecords: invalid ? null : index % 3 });
    }
    return route.fulfill({ json: { data: { from, to, timezone: 'Asia/Phnom_Penh', days, current: { guestRecords: 31 } } } });
  });
  await page.route('**/api/v1/invitations/101/check-in/summary', route =>
    route.fulfill({ json: { data: { totalGuests: 31, checkedIn: 7, remaining: 24 } } }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/app/events/101');
  await expect(page.locator('.overview-trend .is-line svg')).toBeVisible();
  await expect(page.locator('.overview-check-in .is-gauge svg')).toBeVisible();
  const donut = page.locator('.overview-rsvp');
  const toggle = donut.getByRole('button', { name: 'Attending 10', exact: true });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await donut.getByRole('button', { name: 'Show all', exact: true }).click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: output + '/dashboard-en-light-1440.png', fullPage: true });
  await page.getByRole('button', { name: 'Daily RSVPs', exact: true }).click();
  await expect(page.locator('.overview-trend .is-stacked-bar svg')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: output + '/dashboard-stacked-en-light-1440.png', fullPage: true });
  const scans = [];
  for (const width of [320, 375, 390, 430, 667, 768, 900, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width === 667 ? 375 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), String(width)).toBe(true);
    if ([390, 1440].includes(width)) {
      const scan = await new AxeBuilder({ page }).include('#event-module-content').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      scans.push({ width, violations: scan.violations.map(v => v.id) });
      expect(scan.violations.map(v => v.id)).toEqual([]);
    }
  }
  for (const [language, theme] of [['en', 'dark'], ['km', 'light'], ['km', 'dark']]) {
    await page.addInitScript(({ language, theme }) => {
      localStorage.setItem('koupreng.lang', language);
      localStorage.setItem('koupreng.colorMode', theme);
    }, { language, theme });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', theme);
    await expect(page.locator('.overview-trend .is-line svg')).toBeVisible();
    const scan = await new AxeBuilder({ page }).include('#event-module-content').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
    scans.push({ width: 390, language, theme, violations: scan.violations.map(v => v.id) });
    expect(scan.violations.map(v => v.id)).toEqual([]);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: output + '/dashboard-' + language + '-' + theme + '-390.png', fullPage: true });
  }
  await page.addInitScript(() => localStorage.setItem('koupreng.lang', 'en'));
  await page.reload();
  await expect(page.locator('.overview-trend .is-line svg')).toBeVisible();
  invalid = true;
  await page.getByRole('button', { name: '7D', exact: true }).click();
  await expect(page.locator('.overview-trend .kp-chart-canvas')).toHaveCount(0);
  expect(errors).toEqual([]);
  await writeFile(output + '/verification.json', JSON.stringify({ fixture: true, errors, scans }, null, 2));
});

test('every supported Studio category exposes its form groups directly', async ({ page }) => {
  await fixtures(page, 'en', { template: { id: 10, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', supportedEventTypes: ['WEDDING'] } });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/app/events/101/invitation');
  await expect(page.locator('.invitation-studio')).toBeVisible();
  const tabs = await page.locator('[data-studio-tab]').evaluateAll(nodes =>
    nodes.map(node => node.dataset.studioTab).filter(value => value !== 'ticketsQr'));
  expect(tabs.length).toBeGreaterThanOrEqual(4);
  for (const tab of tabs) {
    await chooseStudioSection(page, tab);
    await expect(page.locator('.pe-editor-scroll-body .studio-subsection')).toHaveCount(0);
    const supported = STUDIO_TABS.find(item => item.id === tab).sections;
    const states = await page.locator('.pe-editor-scroll-body .studio-flat-group').evaluateAll(nodes =>
      nodes.map(node => ({ section: node.dataset.studioSection, hidden: node.hidden })));
    for (const state of states) expect(state.hidden, tab + '/' + state.section).toBe(!supported.includes(state.section));
    const groups = page.locator('.pe-editor-scroll-body .studio-flat-group:not([hidden])');
    expect(await groups.count(), tab).toBeGreaterThan(0);
    for (const group of await groups.all()) {
      await group.scrollIntoViewIfNeeded();
      await expect(group).toBeVisible();
      await expect(group.locator(':scope > .studio-flat-group-head button')).toHaveCount(0);
    }
  }
});
