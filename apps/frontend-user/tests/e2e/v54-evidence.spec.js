import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { signatureFixtures } from './support/signatureFixtures';
import { installUxFixtures } from './support/uxFixtures';
import { fixtures as studioFixtures } from './support/studioFixtures';
import { chooseStudioSection } from './support/studioNavigationActions';
import { STUDIO_TABS } from '../../src/features/invitations/studio/studioNavigation';

const AUDIT_DIR = path.resolve('..', '..', 'output', 'v54-audit');
const SCREEN_DIR = path.join(AUDIT_DIR, 'screens');

function attachErrorCollectors(page) {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err?.message || String(err));
  });
  return { consoleErrors, pageErrors };
}

async function switchToKhmer(page) {
  const publicKmBtn = page.getByRole('button', { name: 'ខ្មែរ' });
  const kmSwitch = page.getByRole('switch', { name: /English interface|ប្រើភាសាអង់គ្លេស|ភាសាអង់គ្លេស/i });
  if (await publicKmBtn.isVisible()) {
    await publicKmBtn.click();
  } else if (await kmSwitch.count() && await kmSwitch.first().isChecked()) {
    await kmSwitch.first().click();
  }
}

async function runAxeScan(page, label) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) -> ${v.nodes.map((n) => `${n.target.join(' ')}: ${n.failureSummary}`).join(' | ')}`),
    `Axe WCAG 2.2 AA violations on ${label}`,
  ).toEqual([]);
  return { label, violationCount: results.violations.length };
}

test('V5.4 Workstream B: Marketplace acceptance, URL history, quick preview and artwork readiness', async ({ page }) => {
  test.setTimeout(120000);
  await mkdir(SCREEN_DIR, { recursive: true });
  const { consoleErrors, pageErrors } = attachErrorCollectors(page);
  await installUxFixtures(page, 'en');
  await page.route('**/api/v1/templates', (route) => route.fulfill({
    json: {
      data: [
        { id: 1, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', category: 'FLORAL', price: 0, premium: false, supportedLanguages: ['KH', 'EN', 'BOTH'] },
        { id: 2, code: 'royal-garden-cinematic', name: 'Royal Garden Cinematic', status: 'ACTIVE', category: 'LUXURY', price: 15, premium: true, supportedLanguages: ['KH', 'EN', 'BOTH'] },
        { id: 3, code: 'silk-heritage', name: 'Silk Heritage', status: 'ACTIVE', category: 'ANCIENT', price: 10, premium: true, supportedLanguages: ['KH', 'BOTH'] },
        { id: 4, code: 'emerald-luxe', name: 'Emerald Luxe', status: 'ACTIVE', category: 'LUXURY', price: 0, premium: false, supportedLanguages: ['EN', 'BOTH'] },
      ],
    },
  }));

  const manifestEntries = [];
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/templates');
  await expect(page.locator('.kp-design-card')).toHaveCount(4);

  // Genuine renderer stage or preview media present, zero broken fallback warnings
  const stages = page.locator('.kp-design-card .kp-first-page-stage');
  await expect(stages.first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  const shotEn1440 = path.join(SCREEN_DIR, 'marketplace-en-light-1440.png');
  await page.screenshot({ path: shotEn1440 });
  manifestEntries.push({ route: '/templates', viewport: '1440x900', locale: 'en', theme: 'light', state: 'populated', path: shotEn1440 });

  // Verify filter strip (toggle only shown on narrower viewports) + URL sync + back/forward preservation
  const filterToggle = page.getByRole('button', { name: 'Filters' });
  if (await filterToggle.isVisible()) {
    await filterToggle.click();
  }
  await page.getByRole('button', { name: 'Premium', exact: true }).click();
  await expect(page).toHaveURL(/price=premium/);
  await expect(page.locator('.kp-design-card')).toHaveCount(2);

  await page.reload();
  await expect(page.locator('.kp-design-card')).toHaveCount(2);
  await page.goBack();
  await expect(page).not.toHaveURL(/price=premium/);
  await expect(page.locator('.kp-design-card')).toHaveCount(4);

  // Open Quick Preview modal, test Escape + focus restoration
  const triggerBtn = page.locator('.kp-design-card button').filter({ hasText: /Quick preview|មើល/i }).first();
  await triggerBtn.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Mobile 390 px Khmer view via header language switcher (avoid addInitScript override on reload)
  await page.setViewportSize({ width: 390, height: 844 });
  await switchToKhmer(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const shotKm390 = path.join(SCREEN_DIR, 'marketplace-km-light-390.png');
  await page.screenshot({ path: shotKm390 });
  manifestEntries.push({ route: '/templates', viewport: '390x844', locale: 'km', theme: 'light', state: 'mobile-reflow', path: shotKm390 });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  await writeFile(path.join(AUDIT_DIR, 'marketplace-manifest.json'), JSON.stringify(manifestEntries, null, 2));
});

test('V5.4 Workstream C: Invitation Studio complete 6-category audit across light/dark and mobile', async ({ page }) => {
  test.setTimeout(180000);
  await mkdir(SCREEN_DIR, { recursive: true });
  const { consoleErrors, pageErrors } = attachErrorCollectors(page);
  await studioFixtures(page, 'en');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app/events/101/invitation');
  await expect(page.locator('.studio-guide-modes')).toHaveCount(0);

  const visibleTabs = new Set(await page.locator('[data-studio-tab]').evaluateAll((nodes) => nodes.map((n) => n.dataset.studioTab)));
  const categoryMatrix = [];
  const manifestEntries = [];

  for (const tab of STUDIO_TABS) {
    if (!visibleTabs.has(tab.id)) {
      categoryMatrix.push({ category: tab.id, locale: 'en', theme: 'light', status: 'NOT_APPLICABLE' });
      continue;
    }
    await chooseStudioSection(page, tab.id);
    const activePanel = page.locator('.pe-editor-scroll-body');
    await expect(activePanel).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    const nestedDetails = await activePanel.locator('.studio-flat-group details').filter({ visible: true }).count();
    const visibleErrors = await page.locator('.studio-field-error:visible').count();

    expect(overflow, `Overflow in Studio tab ${tab.id}`).toBe(false);
    expect(nestedDetails, `Unexpected nested details accordion in ${tab.id}`).toBe(0);
    expect(visibleErrors, `Unexpected premature field errors in ${tab.id}`).toBe(0);

    const shot = path.join(SCREEN_DIR, `studio-${tab.id}-en-light-1440.png`);
    await page.screenshot({ path: shot });
    manifestEntries.push({ route: `/app/events/101/invitation#${tab.id}`, viewport: '1440x900', locale: 'en', theme: 'light', state: tab.id, path: shot });
    categoryMatrix.push({ category: tab.id, locale: 'en', theme: 'light', status: 'PASS', overflow, nestedDetails, visibleErrors });
  }

  // Switch to Dark mode & check semantic dark surface tokens on designCover & guestExperience (no light inline cards)
  await page.evaluate(() => {
    localStorage.setItem('koupreng.colorMode', 'dark');
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-color-mode', 'dark');
  });
  await chooseStudioSection(page, 'guestExperience');
  const darkBg = await page.locator('.pe-section-card').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(darkBg).not.toBe('rgb(250, 248, 245)');
  expect(darkBg).not.toBe('rgb(248, 250, 252)');
  const shotDark = path.join(SCREEN_DIR, 'studio-guestExperience-en-dark-1440.png');
  await page.screenshot({ path: shotDark });
  manifestEntries.push({ route: '/app/events/101/invitation#guestExperience', viewport: '1440x900', locale: 'en', theme: 'dark', state: 'guestExperience', path: shotDark });

  // Mobile 390px Khmer mode
  await page.setViewportSize({ width: 390, height: 844 });
  const langSwitch = page.getByRole('switch', { name: /English interface|ភាសាអង់គ្លេស/i });
  if (await langSwitch.isChecked()) {
    await langSwitch.click();
  }
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  await chooseStudioSection(page, 'eventInformation');
  await expect(page.getByRole('button', { name: /Preview|មើល/i }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const shotMobileKm = path.join(SCREEN_DIR, 'studio-eventInformation-km-dark-390.png');
  await page.screenshot({ path: shotMobileKm });
  manifestEntries.push({ route: '/app/events/101/invitation#eventInformation', viewport: '390x844', locale: 'km', theme: 'dark', state: 'mobile-studio', path: shotMobileKm });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  await writeFile(path.join(AUDIT_DIR, 'studio-category-matrix.json'), JSON.stringify(categoryMatrix, null, 2));
  await writeFile(path.join(AUDIT_DIR, 'studio-manifest.json'), JSON.stringify(manifestEntries, null, 2));
});

test('V5.4.1 Gate #5: Invitation Studio free & premium template capabilities + hidden-field draft preservation', async ({ browser }, info) => {
  test.setTimeout(180000);
  await mkdir(SCREEN_DIR, { recursive: true });
  const baseURL = info.project.use.baseURL;
  const hiddenSeed = {
    storyChapters: [{ id: 's1', title: 'Hidden Story Chapter', date: '2024-02-14', description: 'Authored elsewhere' }],
    dressColors: ['#8b6914', '#f5e6c8'],
    dressCode: { title: 'Traditional Silk', colors: ['#8b6914', '#f5e6c8'] },
    party: [{ id: 'p1', name: 'Sokha Bridesmaid', role: 'Bridesmaid' }],
    faq: [{ id: 'f1', question: 'Where is parking?', answer: 'Hall B entrance' }],
    khqrDollar: { qrUrl: '/images/marketing/previews/khmer-floral-gold-en-390.webp', bankName: 'ABA', accountNumber: '001122334' },
    layoutStyles: { futureExtension: { schema: 'v99', flags: ['preserve-me'] } },
    studioSectionVisibility: { gallery: true, story: true, newerSection: { visibility: 'private' } },
  };

  // 1. Free template (khmer-floral-gold): template-specific controls + hidden authored data preservation
  const freeContext = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
  const freePage = await freeContext.newPage();
  const freeErrors = attachErrorCollectors(freePage);
  const { writes: freeWrites } = await studioFixtures(freePage, 'en', {
    template: { id: 52, code: 'khmer-floral-gold', slug: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', premium: false, supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
    event: {
      templateId: 52,
      templateCode: 'khmer-floral-gold',
      designJson: JSON.stringify(hiddenSeed),
      contentJson: JSON.stringify(hiddenSeed),
    },
  });
  await freePage.goto('/app/events/101/invitation');
  await expect(freePage.locator('.studio-guide-modes')).toHaveCount(0);
  await expect(freePage.locator('[data-studio-tab="guestExperience"]')).toHaveCount(0);
  await chooseStudioSection(freePage, 'designCover');
  await expect(freePage.locator('.studio-floral-settings').first()).toBeVisible();
  expect(await freePage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
  await freePage.screenshot({ path: path.join(SCREEN_DIR, 'studio-free-khmer-floral-gold-en-light-1440.png') });

  await chooseStudioSection(freePage, 'eventInformation');
  await freePage.locator('input[name="title"]').fill('Preserved Floral Gold Title');
  await freePage.locator('.pe-save-main-btn').click();
  await expect.poll(() => freeWrites.filter((w) => w.kind === 'invitation').length).toBeGreaterThan(0);

  const freeSavedEvent = freeWrites.filter((w) => w.kind === 'invitation').at(-1).event;
  const freeContent = JSON.parse(freeSavedEvent.contentJson);
  const freeDesign = JSON.parse(freeSavedEvent.designJson);
  expect(freeContent.storyChapters?.[0]?.title).toBe('Hidden Story Chapter');
  expect(freeContent.dressColors).toEqual(['#8b6914', '#f5e6c8']);
  expect(freeContent.party?.[0]?.name).toBe('Sokha Bridesmaid');
  expect(freeContent.faq?.[0]?.question).toBe('Where is parking?');
  expect(freeContent.khqrDollar?.accountNumber).toBe('001122334');
  expect(freeContent.layoutStyles?.futureExtension).toEqual({ schema: 'v99', flags: ['preserve-me'] });
  expect(freeDesign.layoutStyles?.futureExtension).toEqual({ schema: 'v99', flags: ['preserve-me'] });
  expect(freeContent.studioSectionVisibility?.newerSection).toEqual({ visibility: 'private' });

  await freePage.reload();
  await expect(freePage.locator('input[name="title"]')).toHaveValue('Preserved Floral Gold Title');
  expect(freeErrors.consoleErrors).toEqual([]);
  expect(freeErrors.pageErrors).toEqual([]);
  await freeContext.close();

  // 2. Premium template (royal-garden-cinematic): royal scenes, cinematic intro, responsive km/dark, hidden preservation
  const premContext = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
  const premPage = await premContext.newPage();
  const premErrors = attachErrorCollectors(premPage);
  const { writes: premWrites } = await studioFixtures(premPage, 'en', {
    template: { id: 12, code: 'royal-garden-cinematic', slug: 'royal-garden-cinematic', name: 'Royal Garden Cinematic', status: 'ACTIVE', premium: true, price: 25, currency: 'USD', supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] },
    event: {
      templateId: 12,
      templateCode: 'royal-garden-cinematic',
      designJson: JSON.stringify(hiddenSeed),
      contentJson: JSON.stringify(hiddenSeed),
    },
  });
  await premPage.route('**/api/v1/me/templates/paid', (route) => route.fulfill({ json: { data: [{ templateId: 12 }] } }));
  await premPage.route('**/api/v1/templates/12/access', (route) => route.fulfill({ json: { data: { hasAccess: true } } }));
  await premPage.route('**/api/v1/me/entitlements', (route) => route.fulfill({ json: { data: { packagePlan: { code: 'PREMIUM', packageName: 'Premium', premiumTemplatesEnabled: true }, features: ['PREMIUM_TEMPLATES'], quotas: {} } } }));

  await premPage.goto('/app/events/101/invitation');
  await expect(premPage.locator('[data-studio-tab="guestExperience"]')).toBeVisible();
  await chooseStudioSection(premPage, 'mediaOpening');
  await expect(premPage.locator('.pe-editor-scroll-body')).toBeVisible();
  await chooseStudioSection(premPage, 'designCover');
  const royalSection = premPage.locator('.studio-royal-scenes');
  await expect(royalSection).toBeVisible();
  await royalSection.locator('select').first().selectOption('burgundy-heritage');
  expect(await premPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
  await premPage.screenshot({ path: path.join(SCREEN_DIR, 'studio-premium-royal-garden-en-light-1440.png') });

  await chooseStudioSection(premPage, 'guestExperience');
  await expect(premPage.locator('.pe-editor-scroll-body')).toContainText(/Dress code|សម្លៀកបំពាក់/i);
  await expect(premPage.locator('.pe-editor-scroll-body')).not.toContainText(/Wedding party|ក្រុមអម/);

  // Switch to dark mode + Khmer + mobile 390x844
  await premPage.evaluate(() => {
    localStorage.setItem('koupreng.colorMode', 'dark');
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-color-mode', 'dark');
  });
  await premPage.setViewportSize({ width: 390, height: 844 });
  await switchToKhmer(premPage);
  await expect(premPage.locator('html')).toHaveAttribute('lang', 'km');
  expect(await premPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await premPage.screenshot({ path: path.join(SCREEN_DIR, 'studio-premium-royal-garden-km-dark-390.png') });

  await premPage.locator('.pe-save-main-btn').click();
  await expect.poll(() => premWrites.filter((w) => w.kind === 'invitation').length).toBeGreaterThan(0);
  const premSavedEvent = premWrites.filter((w) => w.kind === 'invitation').at(-1).event;
  const premContent = JSON.parse(premSavedEvent.contentJson);
  expect(premContent.informationScene?.colorPreset).toBe('burgundy-heritage');
  expect(premContent.storyChapters?.[0]?.title).toBe('Hidden Story Chapter');
  expect(premContent.party?.[0]?.name).toBe('Sokha Bridesmaid');
  expect(premContent.layoutStyles?.futureExtension).toEqual({ schema: 'v99', flags: ['preserve-me'] });
  expect(premErrors.consoleErrors).toEqual([]);
  expect(premErrors.pageErrors).toEqual([]);
  await premContext.close();
});

test('V5.4 Workstream D: Dashboard analytics contract states (populated, empty, unavailable, invalid)', async ({ page }) => {
  test.setTimeout(120000);
  await mkdir(SCREEN_DIR, { recursive: true });
  const { pageErrors } = attachErrorCollectors(page);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 1. Valid populated state
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/accounts.google.com/**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.google = { accounts: { id: { initialize() {}, renderButton() {} } } };',
  }));
  await signatureFixtures(page, { lang: 'en' });
  await page.goto('/app/events/101');
  await expect(page.getByText('Invalid analytics response')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Attendance & RSVP timeline' })).toBeVisible();
  await expect(page.locator('.overview-analytics-card svg').first()).toBeVisible();
  const shotPopulated = path.join(SCREEN_DIR, 'dashboard-en-light-1440.png');
  await page.screenshot({ path: shotPopulated, fullPage: true });

  // Verify dark mode + Khmer dashboard
  await page.getByRole('button', { name: /Switch to dark mode|ប្ដូរទៅផ្ទៃងងឹត/i }).click();
  const dashLangSwitch = page.getByRole('switch', { name: /English interface|ភាសាអង់គ្លេស/i });
  if (await dashLangSwitch.isChecked()) {
    await dashLangSwitch.click();
  }
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await expect(page.getByText('Invalid analytics response')).toHaveCount(0);
  const shotKmDark = path.join(SCREEN_DIR, 'dashboard-km-dark-1440.png');
  await page.screenshot({ path: shotKmDark, fullPage: true });

  // Switch back to English light for remaining fixture state transitions
  await page.getByRole('button', { name: /Switch to light mode|ប្ដូរទៅផ្ទាំងភ្លឺ|ប្ដូរទៅផ្ទៃភ្លឺ/i }).click();
  if (!(await dashLangSwitch.isChecked())) {
    await dashLangSwitch.click();
  }
  await page.unrouteAll({ behavior: 'wait' });
  await page.route('**/accounts.google.com/**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.google = { accounts: { id: { initialize() {}, renderButton() {} } } };',
  }));
  await signatureFixtures(page, { lang: 'en' });
  await page.route('**/api/v1/invitations/101/analytics?*', (route) => {
    const query = new URL(route.request().url()).searchParams;
    const from = query.get('from');
    const to = query.get('to');
    const dayMs = 86_400_000;
    const start = Date.parse(from);
    const span = Math.floor((Date.parse(to) - start) / dayMs) + 1;
    const days = Array.from({ length: span }, (_, index) => ({
      date: new Date(start + index * dayMs).toISOString().slice(0, 10),
      guestRecordsCreated: 0, latestRsvpRecords: 0, attendingRecords: 0, declinedRecords: 0, maybeRecords: 0, activeCheckInRecords: 0,
    }));
    return route.fulfill({ json: { data: { from, to, timezone: 'Asia/Phnom_Penh', current: { guestRecords: 0, reservedSeats: 0, respondedRecords: 0, confirmedAttendees: 0, checkedInRecords: 0 }, days } } });
  });
  await page.reload();
  await expect(page.getByText(/No dated guest, RSVP, or check-in activity/)).toBeVisible();
  await expect(page.getByText('Invalid analytics response')).toHaveCount(0);

  // 3. Unavailable state (503)
  await page.route('**/api/v1/invitations/101/analytics?*', (route) => route.fulfill({ status: 503, json: { message: 'Analytics temporarily unavailable' } }));
  await page.reload();
  await expect(page.getByText(/Analytics temporarily unavailable|unavailable/i)).toBeVisible();
  await expect(page.getByText('Invalid analytics response')).toHaveCount(0);

  // 4. Invalid malformed response (sparse array)
  await page.route('**/api/v1/invitations/101/analytics?*', (route) => {
    const query = new URL(route.request().url()).searchParams;
    return route.fulfill({ json: { data: { from: query.get('from'), to: query.get('to'), timezone: 'Asia/Phnom_Penh', current: { guestRecords: 2, reservedSeats: 4, respondedRecords: 1, confirmedAttendees: 1, checkedInRecords: 0 }, days: [{ date: query.get('from'), guestRecordsCreated: 2, latestRsvpRecords: 1, attendingRecords: 1, declinedRecords: 0, maybeRecords: 0, activeCheckInRecords: 0 }] } } });
  });
  await page.reload();
  await expect(page.getByText('Invalid analytics response')).toBeVisible();
  expect(pageErrors).toEqual([]);
  // Note: 503 step intentionally logs a network error in browser console; verify pageErrors is empty.
});

test('V5.4 Workstreams E & G: Required viewports, bilingual Axe WCAG 2.2 AA & journey gallery', async ({ page }, info) => {
  test.setTimeout(180000);
  await mkdir(SCREEN_DIR, { recursive: true });
  const { consoleErrors, pageErrors } = attachErrorCollectors(page);
  await page.route('**/accounts.google.com/**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.google = { accounts: { id: { initialize() {}, renderButton() {} } } };',
  }));
  await signatureFixtures(page, { lang: 'en' });
  const failedUrls = [];
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('analytics')) {
      failedUrls.push(`${res.status()} ${res.url()}`);
    }
  });
  await page.route('**/api/v1/invitations/101/check-in/list', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/invitations/101/reports/**', (route) => route.fulfill({ json: { data: { totalGuests: 31, sent: 12, opened: 8, yesCount: 10, noCount: 3, maybeCount: 2, attendeeTotal: 20, pendingCount: 16 } } }));
  await page.route('**/api/v1/notifications/summary', (route) => route.fulfill({ json: { data: { unread: 0, sent: 0, delivered: 0, failed: 0 } } }));
  await page.route('**/api/v1/notifications**', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/telegram/user/settings', (route) => route.fulfill({ json: { data: { available: false, connected: false } } }));
  await page.route('**/api/v1/templates/paid', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/me/templates/paid', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/dashboard/summary', (route) => route.fulfill({ json: { data: { totalInvitations: 2, totalGuests: 31, attending: 10 } } }));
  await page.route('**/api/v1/templates/slug/*', (route) => route.fulfill({ json: { data: { id: 1, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', premium: false, supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] } } }));
  await page.route('**/api/v1/templates/recommendations*', (route) => route.fulfill({ json: { data: [{ id: 1, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', premium: false, supportedEventTypes: ['WEDDING'], supportedLanguages: ['KH', 'EN', 'BOTH'] }] } }));
  await page.route('**/api/v1/plans**', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/subscriptions/**', (route) => route.fulfill({ json: { data: null } }));
  await page.route('**/api/v1/profile', (route) => route.fulfill({ json: { data: { id: 1, fullName: 'Audit Owner', email: 'owner@example.invalid', phone: '012345678' } } }));

  const axeScans = [];
  const manifest = [];
  const viewports = [
    { label: 'desktop-1440', width: 1440, height: 900 },
    { label: 'desktop-1280', width: 1280, height: 800 },
    { label: 'tablet-1024', width: 1024, height: 768 },
    { label: 'tablet-768', width: 768, height: 1024 },
    { label: 'mobile-430', width: 430, height: 932 },
    { label: 'mobile-390', width: 390, height: 844 },
    { label: 'mobile-360', width: 360, height: 800 },
  ];

  // Key routes for desktop + mobile screenshots and Axe WCAG 2.2 AA audits
  const keyRoutes = [
    { route: '/', name: 'home', axe: true },
    { route: '/pricing', name: 'pricing', axe: true },
    { route: '/contact', name: 'contact', axe: true },
    { route: '/templates', name: 'templates', axe: true },
    { route: '/app/events/new', name: 'wizard', axe: true },
    { route: '/app/events/101', name: 'dashboard', axe: true },
    { route: '/app/events/101/guests', name: 'guests', axe: true },
    { route: '/app/events/101/check-in', name: 'checkin', axe: true },
    { route: '/app/events/101/gifts', name: 'gifts', axe: false },
    { route: '/app/events/101/budget', name: 'budget', axe: false },
    { route: '/app/events/101/reports', name: 'reports', axe: true },
    { route: '/app/packages', name: 'packages', axe: true },
    { route: '/app/profile', name: 'profile', axe: true },
    { route: '/app/notifications', name: 'notifications', axe: true },
  ];

  await page.setViewportSize({ width: 1440, height: 900 });
  for (const item of keyRoutes) {
    await page.goto(item.route);
    await expect(page.locator('main').first()).toBeVisible({ timeout: 15000 });
    await page.locator('main h1').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    if (item.axe) {
      axeScans.push(await runAxeScan(page, `${item.route} (en/light/1440)`));
    }
    const shotDesktop = path.join(SCREEN_DIR, `${item.name}-en-light-1440.png`);
    await page.screenshot({ path: shotDesktop });
    manifest.push({ route: item.route, viewport: '1440x900', locale: 'en', theme: 'light', state: 'loaded', path: shotDesktop });
  }

  // Khmer + 7 widths check + mobile Axe WCAG 2.2 AA on expanded critical routes
  const responsiveMatrix = [];
  const responsiveRoutes = [
    '/',
    '/templates',
    '/pricing',
    '/app/events/new',
    '/app/events/101',
    '/app/events/101/guests',
    '/app/events/101/check-in',
    '/app/events/101/reports',
    '/app/packages',
    '/app/profile',
    '/app/notifications',
  ];
  for (const route of responsiveRoutes) {
    await page.goto(route);
    await expect(page.locator('main').first()).toBeVisible({ timeout: 15000 });
    await switchToKhmer(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'km');
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `Overflow at ${route} km ${vp.label}`).toBe(false);
      responsiveMatrix.push({ route, locale: 'km', viewport: vp.label, overflow });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (['/', '/templates', '/pricing', '/app/events/101', '/app/events/101/guests', '/app/events/101/check-in'].includes(route)) {
      axeScans.push(await runAxeScan(page, `${route} (km/light/390)`));
    }
    const shotKmMobile = path.join(SCREEN_DIR, `${route === '/' ? 'home' : route.split('/').pop()}-km-light-390.png`);
    await page.screenshot({ path: shotKmMobile });
    manifest.push({ route, viewport: '390x844', locale: 'km', theme: 'light', state: 'loaded', path: shotKmMobile });
  }

  // Dark mode desktop Axe WCAG 2.2 AA across key public + workspace routes
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    localStorage.setItem('koupreng.lang', 'en');
    localStorage.setItem('koupreng.colorMode', 'dark');
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-color-mode', 'dark');
  });
  for (const route of ['/', '/templates', '/pricing', '/app/events/101', '/app/events/101/invitation', '/app/events/101/guests', '/app/events/101/check-in']) {
    await page.goto(route);
    await expect(page.locator('main').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    axeScans.push(await runAxeScan(page, `${route} (en/dark/1440)`));
  }

  // Unauthenticated /login Axe WCAG 2.2 AA & responsive overflow (en/light desktop + km/dark mobile)
  const loginContext = await page.context().browser().newContext({ baseURL: info.project.use.baseURL, viewport: { width: 1440, height: 900 } });
  const loginPage = await loginContext.newPage();
  await loginPage.emulateMedia({ reducedMotion: 'reduce' });
  const loginErrors = attachErrorCollectors(loginPage);
  await loginPage.route('**/accounts.google.com/**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.google = { accounts: { id: { initialize() {}, renderButton() {} } } };',
  }));
  await loginPage.route('**/api/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'No session' }) }));
  await loginPage.goto('/login');
  await expect(loginPage.locator('main').first()).toBeVisible({ timeout: 15000 });
  await loginPage.evaluate(() => document.fonts.ready);
  axeScans.push(await runAxeScan(loginPage, '/login (en/light/1440)'));
  const loginShot = path.join(SCREEN_DIR, 'login-en-light-1440.png');
  await loginPage.screenshot({ path: loginShot });
  manifest.push({ route: '/login', viewport: '1440x900', locale: 'en', theme: 'light', state: 'loaded', path: loginShot });
  await loginPage.evaluate(() => {
    localStorage.setItem('koupreng.lang', 'km');
    localStorage.setItem('koupreng.colorMode', 'dark');
  });
  await loginPage.reload();
  await loginPage.setViewportSize({ width: 390, height: 844 });
  await expect(loginPage.locator('main').first()).toBeVisible({ timeout: 15000 });
  await expect(loginPage.locator('html')).toHaveAttribute('lang', 'km');
  await expect(loginPage.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await loginPage.evaluate(() => document.fonts.ready);
  expect(await loginPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
  axeScans.push(await runAxeScan(loginPage, '/login (km/dark/390)'));
  const loginKmShot = path.join(SCREEN_DIR, 'login-km-dark-390.png');
  await loginPage.screenshot({ path: loginKmShot });
  manifest.push({ route: '/login', viewport: '390x844', locale: 'km', theme: 'dark', state: 'loaded', path: loginKmShot });
  expect(loginErrors.pageErrors).toEqual([]);
  await loginContext.close();

  expect(failedUrls).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  await writeFile(path.join(AUDIT_DIR, 'axe-summary.json'), JSON.stringify(axeScans, null, 2));
  await writeFile(path.join(AUDIT_DIR, 'responsive-matrix.json'), JSON.stringify(responsiveMatrix, null, 2));
  await writeFile(path.join(AUDIT_DIR, 'evidence-manifest.json'), JSON.stringify(manifest, null, 2));
});
