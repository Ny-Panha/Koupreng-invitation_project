import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fixtures } from './support/studioFixtures.js';
import { fixtureToken } from './support/fixtureToken.js';

const SCREENSHOT_DIR = path.resolve('../../output/playwright/v7');
const ADMIN_ORIGIN = 'http://127.0.0.1:4174';

const VIEWPORTS = [
  { name: 'small-mobile', width: 320, height: 720 },
  { name: 'std-mobile-360', width: 360, height: 800 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'iphone-390', width: 390, height: 844 },
  { name: 'large-mobile', width: 430, height: 932 },
  { name: 'small-tablet', width: 768, height: 1024 },
  { name: 'tablet-820', width: 820, height: 1180 },
  { name: 'large-tablet', width: 1024, height: 768 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'large-desktop', width: 1920, height: 1080 },
];

async function installAdminV7Fixtures(page, { lang = 'en', dark = false } = {}) {
  await page.addInitScript(
    ({ token, lang, dark }) => {
      localStorage.setItem(
        'koupreng.admin.auth',
        JSON.stringify({
          accessToken: token,
          user: { id: 1, fullName: 'V7 Admin', email: 'admin@koupreng.test', role: 'ADMIN' },
        })
      );
      localStorage.setItem('koupreng.admin.lang', lang);
      if (dark) {
        localStorage.setItem('koupreng.colorMode', 'dark');
      } else {
        localStorage.removeItem('koupreng.colorMode');
      }
    },
    { token: fixtureToken, lang, dark }
  );

  await page.route('**/api/**', async (route) => {
    const reqUrl = new URL(route.request().url());
    const pathname = reqUrl.pathname;
    const ok = (data) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data }),
      });

    if (pathname.endsWith('/i18n/messages')) return ok({ messages: {} });
    if (pathname.endsWith('/admin/dashboard') || pathname.includes('/dashboard/summary')) {
      return ok({
        totalUsers: 142,
        totalInvitations: 318,
        pendingPayments: 3,
        totalRevenueUsd: 2450,
        totalRevenueKhr: 8200000,
        recentPayments: [
          { id: 1, orderCode: 'ORD-V7-001', status: 'PAID', paidAmount: 29, currency: 'USD', paidAt: '2026-12-01T08:00:00Z' },
          { id: 2, orderCode: 'ORD-V7-002', status: 'PENDING', amount: 120000, currency: 'KHR', paidAt: '2026-12-01T09:15:00Z' },
        ],
        recentUsers: [
          { id: 11, fullName: 'Sokha Chan', email: 'sokha@example.test', role: 'USER', active: true, createdAt: '2026-12-01T07:00:00Z' },
        ],
      });
    }
    if (pathname.endsWith('/admin/users') || pathname.endsWith('/admin/customers')) {
      return ok([
        { id: 11, fullName: 'Sokha Chan', email: 'sokha@example.test', phone: '012345678', role: 'USER', active: true, invitationCount: 3, packageName: 'Premium', subscriptionStatus: 'ACTIVE', createdAt: '2026-12-01T07:00:00Z' },
        { id: 12, fullName: 'Dara Kem', email: 'dara@example.test', phone: '098765432', role: 'USER', active: false, invitationCount: 1, packageName: 'Basic', subscriptionStatus: 'EXPIRED', createdAt: '2026-11-28T07:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/payments')) {
      return ok([
        { id: 1, orderCode: 'ORD-V7-001', customerEmail: 'sokha@example.test', itemType: 'TEMPLATE', templateName: 'Khmer Celestial', amount: 29, paidAmount: 29, currency: 'USD', status: 'PAID', provider: 'ABA_PAYWAY', createdAt: '2026-12-01T08:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/templates')) {
      return ok([
        { id: 10, code: 'khmer-celestial', name: 'Khmer Celestial', category: 'TRADITIONAL', status: 'ACTIVE', premium: true, featured: true, activeVersionNumber: 3, createdAt: '2026-11-15T08:00:00Z' },
      ]);
    }
    if (pathname.includes('/alerts')) return ok([]);
    return ok({});
  });
}

async function assertNoOverflow(page, label) {
  await page.evaluate(() => document.fonts?.ready);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow ${metrics.scrollWidth} > ${metrics.innerWidth}`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe('Koupreng V7 Responsive & Accessibility Matrix', () => {
  test.beforeAll(async () => {
    await mkdir(SCREENSHOT_DIR, { recursive: true });
  });

  test('User routes pass 11-viewport responsive matrix without overflow', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await fixtures(page, 'en', {
      event: {
        id: 101,
        slug: 'audit-event',
        title: 'Dara & Sokha Wedding',
        groomName: 'Dara',
        brideName: 'Sokha',
        status: 'PUBLISHED',
      },
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const routes = [
      { key: 'dashboard', path: '/app/events/101' },
      { key: 'templates', path: '/templates' },
      { key: 'studio', path: '/app/events/101/invitation' },
      { key: 'guests', path: '/app/events/101/guests' },
      { key: 'seating', path: '/app/events/101/seating' },
      { key: 'checkin', path: '/app/events/101/check-in' },
      { key: 'tickets', path: '/app/events/101/tickets/design' },
      { key: 'public', path: '/i/audit-event' },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await page.locator('main, [role="main"]').first().waitFor({ state: 'visible', timeout: 15000 });
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await assertNoOverflow(page, `user:${r.key}@${vp.width}x${vp.height}`);

        if (r.key === 'studio') {
          if (vp.width === 320) {
            await expect(page.locator('.studio-toolbar-actions')).toBeVisible();
            await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-studio-320.png') });
          } else if (vp.width === 768) {
            await expect(page.locator('.studio-section-list button').first()).toBeVisible();
            await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-studio-768.png') });
          } else if (vp.width === 1440) {
            await expect(page.locator('.pe-preview-column')).toBeVisible();
          }
        }
        if (r.key === 'dashboard' && vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-dashboard-390-light.png') });
        }
        if (r.key === 'dashboard' && vp.width === 1440) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-dashboard-1440-light.png') });
        }
        if (r.key === 'templates' && vp.width === 1440) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-templates-1440.png') });
        }
        if (r.key === 'guests' && vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-guests-390.png') });
        }
        if (r.key === 'seating' && vp.width === 1440) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-seating-1440.png') });
        }
        if (r.key === 'checkin' && vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-checkin-390.png') });
        }
        if (r.key === 'tickets' && vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-ticket-390.png') });
        }
        if (r.key === 'tickets' && vp.width === 1440) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-ticket-1440.png') });
        }
        if (r.key === 'public' && vp.width === 1440) {
          await expect(page.locator('.ee-cover, .ee-section, .tx-hero, .kc-hero, button').first()).toBeVisible({ timeout: 10000 });
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-public-1440.png') });
        }
      }
    }

    expect(errors).toEqual([]);
  });

  test('Admin routes pass 11-viewport responsive matrix with mobile card tables & tablet rail', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await installAdminV7Fixtures(page, { lang: 'en', dark: false });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const adminRoutes = [
      { key: 'admin-dashboard', path: `${ADMIN_ORIGIN}/dashboard` },
      { key: 'admin-users', path: `${ADMIN_ORIGIN}/users` },
      { key: 'admin-payments', path: `${ADMIN_ORIGIN}/payments` },
      { key: 'admin-templates', path: `${ADMIN_ORIGIN}/templates` },
    ];

    for (const r of adminRoutes) {
      await page.goto(r.path);
      await page.locator('main h1, main h2, main table, main .dashboard-metric').first().waitFor({ state: 'visible', timeout: 15000 });
      if (r.key === 'admin-users' || r.key === 'admin-payments') {
        await expect(page.locator('main table tbody tr').first()).toBeVisible({ timeout: 10000 });
      } else if (r.key === 'admin-templates') {
        await expect(page.locator('main article, main table tbody tr').first()).toBeVisible({ timeout: 10000 });
      }
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await assertNoOverflow(page, `${r.key}@${vp.width}x${vp.height}`);
        if (r.key === 'admin-dashboard' && vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-dashboard-390.png') });
        }
        if (r.key === 'admin-dashboard' && vp.width === 820) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-dashboard-820.png') });
        }
        if (r.key === 'admin-users' && vp.width === 390) {
          await expect(page.locator('main table tbody tr').first()).toHaveCSS('display', /^(?:block|grid)$/);
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-users-390.png') });
        }
        if (r.key === 'admin-payments' && vp.width === 390) {
          await expect(page.locator('main table tbody tr').first()).toHaveCSS('display', /^(?:block|grid)$/);
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-payments-390.png') });
        }
      }
    }

    expect(errors).toEqual([]);
  });

  test('Check-In USB HID Enter scanner submit, Studio Dark Mode, and Khmer typography screenshots', async ({ page }) => {
    await fixtures(page, 'km');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/api/v1/invitations/101/check-in/scan', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { status: 'SUCCESS', guestName: 'Sokha', tableNumber: 'VIP 2', checkedInAt: '2026-12-20T10:00:00Z' },
        }),
      })
    );

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app/events/101/check-in');
    const tokenInput = page.locator('textarea.checkin-textarea');
    await expect(tokenInput).toBeVisible();
    await tokenInput.fill('https://koupreng.example/i/audit-event?token=audit-guest');
    const scanRequest = page.waitForRequest('**/api/v1/invitations/101/check-in/scan');
    await tokenInput.press('Enter');
    await scanRequest;

    await page.goto('/i/audit-event');
    await expect(page.locator('.ee-cover, .ee-section, .tx-hero, .kc-hero, h1, h2').first()).toBeVisible({ timeout: 10000 });
    await page.evaluate(() => document.fonts?.ready);
    await assertNoOverflow(page, 'user:public-km@390x844');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-public-390-km.png') });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/app/events/101');
    await expect(page.locator('.ev-dash-title, main h1, main h2').first()).toBeVisible({ timeout: 10000 });
    await page.evaluate(() => document.fonts?.ready);
    await assertNoOverflow(page, 'user:dashboard-km@768x1024');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-dashboard-768-km.png') });

    // Dark theme checks on Studio (1440) and Dashboard (390) using real UI toggle
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app/events/101');
    await expect(page.locator('.ev-dash-title, main h1, main h2').first()).toBeVisible({ timeout: 10000 });
    await page.locator('button.app-theme-toggle').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-dashboard-390-dark.png') });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/app/events/101/invitation');
    await expect(page.locator('.invitation-studio')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await expect(page.locator('.studio-preview-recovery')).toHaveCount(0, { timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'user-studio-1440-dark.png') });
  });

  test('WCAG 2.2 AA Axe checks pass with zero critical or serious violations on core routes', async ({ page }) => {
    test.setTimeout(120_000);
    await fixtures(page, 'en');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const [label, url, width, height] of [
      ['user-dashboard-390', '/app/events/101', 390, 844],
      ['user-templates-1440', '/templates', 1440, 900],
      ['user-studio-1440', '/app/events/101/invitation', 1440, 900],
      ['user-checkin-390', '/app/events/101/check-in', 390, 844],
      ['user-public-390', '/i/audit-event', 390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(url);
      await page.locator('main, [role="main"]').first().waitFor({ state: 'visible', timeout: 15000 });
      await page.evaluate(() => document.fonts?.ready);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const seriousOrCritical = results.violations.filter((v) =>
        ['serious', 'critical'].includes(v.impact)
      );
      expect(
        seriousOrCritical,
        `${label} axe violations: ${JSON.stringify(seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))}`
      ).toEqual([]);
    }

    await installAdminV7Fixtures(page, { lang: 'en', dark: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${ADMIN_ORIGIN}/dashboard`);
    await page.locator('main').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-dashboard-1440-dark.png') });
    const adminResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const adminSerious = adminResults.violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact)
    );
    expect(
      adminSerious,
      `admin-dashboard-1440-dark axe violations: ${JSON.stringify(adminSerious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))}`
    ).toEqual([]);
  });
});
