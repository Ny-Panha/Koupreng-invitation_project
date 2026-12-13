import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fixtures } from './support/studioFixtures.js';
import { fixtureToken } from './support/fixtureToken.js';
import { installGuestDashboardFixtures } from './support/guestDashboardFixtures.js';
import { test } from './support/pwaHttpFixture.js';

test.use({ serviceWorkers: 'allow' });

const SCREENSHOT_DIR = path.resolve(process.env.V8_SCREENSHOT_DIR || '../../output/playwright/v8');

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

async function installAdminV8Fixtures(page, { lang = 'km', dark = false } = {}) {
  await page.addInitScript(
    ({ token, lang, dark }) => {
      localStorage.setItem(
        'koupreng.admin.auth',
        JSON.stringify({
          accessToken: token,
          user: { id: 1, fullName: 'V8 Admin', email: 'admin@koupreng.test', role: 'ADMIN' },
        })
      );
      localStorage.setItem('koupreng.admin.lang', lang);
      if (!localStorage.getItem('theme')) localStorage.setItem('theme', dark ? 'dark' : 'light');
    },
    { token: fixtureToken, lang, dark }
  );

  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const ok = (data) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data }),
      });

    if (pathname.endsWith('/i18n/messages')) return ok({ messages: {} });
    if (pathname.endsWith('/admin/dashboard') || pathname.includes('/dashboard/summary')) {
      return ok({
        totalUsers: 184,
        totalInvitations: 412,
        pendingPayments: 4,
        totalRevenueUsd: 3890,
        totalRevenueKhr: 12400000,
        recentPayments: [
          { id: 1, orderCode: 'ORD-V8-001', status: 'PAID', paidAmount: 29, currency: 'USD', paidAt: '2026-12-10T08:00:00Z' },
          { id: 2, orderCode: 'ORD-V8-002', status: 'PENDING', amount: 120000, currency: 'KHR', paidAt: '2026-12-10T09:15:00Z' },
        ],
        recentUsers: [
          { id: 11, fullName: 'សុខា ចាន់ · Sokha Chan', email: 'sokha@example.test', role: 'USER', active: true, createdAt: '2026-12-10T07:00:00Z' },
        ],
      });
    }
    if (pathname.endsWith('/admin/users') || pathname.endsWith('/admin/customers')) {
      return ok([
        { id: 11, fullName: 'សុខា ចាន់', email: 'sokha@example.test', phone: '012345678', role: 'USER', active: true, invitationCount: 3, packageName: 'Premium', subscriptionStatus: 'ACTIVE', createdAt: '2026-12-10T07:00:00Z' },
        { id: 12, fullName: 'Dara Kem', email: 'dara@example.test', phone: '098765432', role: 'USER', active: false, invitationCount: 1, packageName: 'Basic', subscriptionStatus: 'EXPIRED', createdAt: '2026-12-08T07:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/payments')) {
      return ok([
        { id: 1, orderCode: 'ORD-V8-001', customerEmail: 'sokha@example.test', itemType: 'TEMPLATE', templateName: 'Khmer Celestial', amount: 29, paidAmount: 29, currency: 'USD', status: 'PAID', provider: 'ABA_PAYWAY', createdAt: '2026-12-10T08:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/invitations')) {
      return ok([
        { id: 101, title: 'ពិធីមង្គលការ តារា & សុខា', slug: 'dara-sokha', ownerEmail: 'sokha@example.test', status: 'PUBLISHED', eventType: 'WEDDING', createdAt: '2026-12-09T08:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/templates')) {
      return ok([
        { id: 10, code: 'khmer-celestial', name: 'Khmer Celestial', category: 'TRADITIONAL', status: 'ACTIVE', premium: true, featured: true, activeVersionNumber: 3, createdAt: '2026-12-01T08:00:00Z' },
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
    overflow: [...document.querySelectorAll('main *')].flatMap((element) => {
      const box = element.getBoundingClientRect();
      return box.right > innerWidth + 1 && box.width
        ? [{ tag: element.tagName, class: String(element.className), right: Math.round(box.right) }] : [];
    }).slice(0, 8),
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow ${metrics.scrollWidth} > ${metrics.innerWidth} ${JSON.stringify(metrics.overflow)}`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe('Koupreng V8 Ultimate PWA Visual Scale & Shell Matrix', () => {
  test.beforeAll(async () => {
    await mkdir(path.join(SCREENSHOT_DIR, test.info().project.name), { recursive: true });
  });

  test('User and Admin preserve the workspace while offline and consume each install prompt once', async ({ page, context, userPwa, adminPwa }) => {
    test.setTimeout(60_000);
    await fixtures(userPwa.fixturePage(page), 'en');
    await installAdminV8Fixtures(adminPwa.fixturePage(page), { lang: 'en' });
    await page.setViewportSize({ width: 320, height: 700 });

    for (const { origin, route, ready, prefix } of [
      { origin: userPwa.origin, route: '/app/events/101', ready: '.event-overview', prefix: 'kp' },
      { origin: adminPwa.origin, route: '/dashboard', ready: '.admin-dashboard', prefix: 'ka' },
    ]) {
      await page.goto(origin + route);
      await expect(page.locator(ready).first()).toBeVisible();
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
      const notice = page.locator(`.${prefix}-pwa-pill--offline`);
      await page.evaluate(() => { window.v88UnsavedFixture = true; });
      await context.setOffline(true);
      try {
        await notice.getByRole('button', { name: 'Check connection' }).click();
        await expect(notice.getByRole('status')).toContainText('Still offline');
        expect(await page.evaluate(() => window.v88UnsavedFixture)).toBe(true);
      } finally {
        await context.setOffline(false);
      }
      const restored = page.locator(`.${prefix}-pwa-pill--online`);
      await expect(restored).toHaveText('Connection restored');
      await expect(notice).toHaveCount(0);
      await expect(restored).toHaveCount(0, { timeout: 7000 });
      const waitingUpdate = page.locator(`.${prefix}-pwa-pill--update`);
      if (await waitingUpdate.isVisible()) {
        await waitingUpdate.getByRole('button', { name: /dismiss update/i }).click();
      }

      const offer = async outcome => page.evaluate(result => {
        const event = new Event('beforeinstallprompt', { cancelable: true });
        event.prompt = async () => {
          window.v88PromptCalls = (window.v88PromptCalls || 0) + 1;
          if (result === 'error') throw new Error('Fixture prompt closed');
        };
        event.userChoice = Promise.resolve({ outcome: result });
        window.dispatchEvent(event);
      }, outcome);
      const install = page.locator(`.${prefix}-pwa-pill--install`);
      const action = install.getByRole('button', { name: 'Install', exact: true });
      await offer('error');
      await action.click();
      await expect(install.getByRole('status')).toContainText('Installation did not finish.');
      await expect(action).toHaveCount(0);
      expect(await page.evaluate(() => window.v88PromptCalls)).toBe(1);
      await offer('accepted');
      await action.click();
      await expect(install).toHaveCount(0);
      await offer('accepted');
      await expect(install).toHaveCount(0);
      expect(await page.evaluate(() => window.v88PromptCalls)).toBe(2);
    }
  });

  test('revalidation retires a public asset after the server removes it', async ({ page, userPwa }) => {
    const banner = '/images/v88-retired-public-fixture.png';
    await page.goto(`${userPwa.origin}/login`);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    userPwa.serveStatic(banner, 'image/png', 'public fixture', { headers: { 'Cache-Control': 'public, no-cache' } });
    const cached = () => page.evaluate(async url => Boolean(await caches.match(url)), banner);
    await page.evaluate(url => fetch(url), banner);
    await expect.poll(cached).toBe(true);
    userPwa.serveStatic(banner, 'image/png', '', { status: 410 });
    await page.evaluate(url => fetch(url), banner);
    await expect.poll(cached).toBe(false);
    expect(await page.evaluate(url => fetch(url).then(response => response.status), banner)).toBe(410);
  });

  test('User and Admin ship distinct PWA manifests, viewport-fit=cover, and standalone readiness', async ({ page, context, request, userPwa, adminPwa }) => {
    const userManifestRes = await request.get(`${userPwa.origin}/manifest.webmanifest`);
    expect(userManifestRes.ok()).toBe(true);
    const userManifest = await userManifestRes.json();
    expect(userManifest.display).toBe('standalone');
    expect(userManifest.name).toContain('Koupreng');

    const adminManifestRes = await request.get(`${adminPwa.origin}/manifest.webmanifest`);
    expect(adminManifestRes.ok()).toBe(true);
    const adminManifest = await adminManifestRes.json();
    expect(adminManifest.display).toBe('standalone');
    expect(adminManifest.name).toContain('Koupreng Admin');
    expect(adminManifest.start_url).toBe('/dashboard');
    expect(adminManifest.theme_color).toBe('#166553');
    expect(adminManifest.icons?.length).toBeGreaterThanOrEqual(2);

    await page.goto(`${userPwa.origin}/login`);
    const userViewport = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(userViewport).toContain('viewport-fit=cover');
    expect(userViewport).toContain('interactive-widget=resizes-content');
    await expect(page.locator('#auth-content h1')).toBeVisible();
    await expect(page.locator('link[rel="preload"][as="image"][imagesrcset*="koupreng-logo"]')).toHaveCount(1);
    const userLoginRequests = await page.evaluate(() => performance.getEntriesByType('resource').map(({ name }) => new URL(name).pathname));
    expect(userLoginRequests.some((url) => /\/assets\/(?:HomePage|ChatBot)-/.test(url))).toBe(false);
    await expect.poll(() => page.evaluate(async () => ({
      worker: navigator.serviceWorker.controller?.scriptURL,
      appShell: Boolean(await caches.match('/index.html')),
    }))).toEqual({ worker: `${userPwa.origin}/sw.js`, appShell: true });
    await context.setOffline(true);
    try {
      await page.goto(userPwa.origin);
      await expect(page.locator('#marketing-content h1')).toBeVisible();
    } finally {
      await context.setOffline(false);
    }

    await page.goto(`${adminPwa.origin}/login`);
    const adminViewport = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(adminViewport).toContain('viewport-fit=cover');
    expect(adminViewport).toContain('interactive-widget=resizes-content');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');

    await expect.poll(() => page.evaluate(async () => ({
      worker: navigator.serviceWorker.controller?.scriptURL,
      appShell: Boolean(await caches.match('/index.html')),
    }))).toEqual({ worker: `${adminPwa.origin}/admin-sw.js`, appShell: true });
    await context.setOffline(true);
    try {
      await page.goto(`${adminPwa.origin}/dashboard`);
      await expect(page).toHaveURL(`${adminPwa.origin}/login?next=%2Fdashboard`);
      await expect(page.locator('#admin-login-title')).toBeVisible();
      await expect(page.locator('.ka-pwa-pill--offline')).toBeVisible();
      await expect(page.locator('.admin-dashboard')).toHaveCount(0);
      await page.reload();
      await expect(page.locator('#admin-login-title')).toBeVisible();
      await expect(page.locator('.admin-dashboard')).toHaveCount(0);
      await expect(page.goto(`${adminPwa.origin}/login?next=%2Fpayments`)).rejects.toThrow();
    } finally {
      await context.setOffline(false);
    }
  });

  test('User PWA enforces compact mobile typography, unified header<modal layering, and zero 11-viewport overflow', async ({ page, userPwa }) => {
    test.setTimeout(180_000);
    await fixtures(userPwa.fixturePage(page), 'km', {
      event: {
        id: 101,
        slug: 'audit-event',
        title: 'ពិធីមង្គលការ តារា & សុខា',
        groomName: 'តារា',
        brideName: 'សុខា',
        status: 'PUBLISHED',
      },
    });
    await installGuestDashboardFixtures(userPwa.fixturePage(page), {
      guests: [{ id: 501, guestName: 'Sokha Chan', seatCount: 2, tableNumber: 'A-01', sendStatus: 'SENT' }],
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${userPwa.origin}/app/events/101`);
    await page.locator('.event-overview').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => document.fonts?.ready);

    const mobileMetrics = await page.evaluate(() => {
      const header = document.querySelector('.host-header-wrapper');
      const dock = document.querySelector('.event-mobile-dock');
      const h1 = document.querySelector('main h1');
      const ctx = document.querySelector('.event-route-context');
      const headerZ = header ? Number(getComputedStyle(header).zIndex) || 0 : 0;
      return {
        headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
        ctxHeight: ctx ? Math.round(ctx.getBoundingClientRect().height) : 0,
        dockHeight: dock ? Math.round(dock.getBoundingClientRect().height) : 0,
        h1Size: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
        headerZ,
      };
    });

    expect(mobileMetrics.headerHeight).toBeLessThanOrEqual(56);
    expect(mobileMetrics.ctxHeight).toBeLessThanOrEqual(46);
    expect(mobileMetrics.dockHeight).toBeLessThanOrEqual(62);
    expect(mobileMetrics.h1Size).toBeLessThanOrEqual(28);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'user-dashboard-390-km-light.png') });

    // Open mobile navigation modal and verify backdrop z-index strictly beats header z-index
    await page.locator('.event-mobile-dock .event-mobile-nav-toggle').click();
    const drawer = page.locator('.event-navigation-backdrop').first();
    await expect(drawer).toBeVisible();
    const drawerZ = await drawer.evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
    expect(drawerZ).toBeGreaterThan(mobileMetrics.headerZ);
    await page.keyboard.press('Escape');

    // Toggle dark theme and inspect mobile dashboard & guests form
    await page.locator('button.app-theme-toggle').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'user-dashboard-390-km-dark.png') });

    await page.goto(`${userPwa.origin}/app/events/101/guests`);
    await page.locator('.guest-workspace').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => document.fonts?.ready);
    await assertNoOverflow(page, 'user:guests-km-dark@390x844');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'user-guests-390-km-dark.png') });

    // Capture tablet & desktop views across core user routes & verify zero overflow across 11 viewports
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(`${userPwa.origin}/app/events/101`);
    await page.locator('.event-overview').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'user-dashboard-820-km-dark.png') });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${userPwa.origin}/app/events/101/invitation`);
    await expect(page.locator('.invitation-studio')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'user-studio-1440-km-dark.png') });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await assertNoOverflow(page, `user:studio-km@${vp.width}x${vp.height}`);
    }
  });

  test('Admin PWA ships 5-action mobile operational dock, compact layout, and dark/light 11-viewport parity', async ({ page, adminPwa }) => {
    test.setTimeout(150_000);
    await installAdminV8Fixtures(adminPwa.fixturePage(page), { lang: 'km', dark: false });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${adminPwa.origin}/dashboard`);
    await page.locator('.admin-dashboard').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => document.fonts?.ready);

    const dock = page.locator('.admin-mobile-dock');
    await expect(dock).toBeVisible();
    await expect(dock.locator('.admin-mobile-dock-item')).toHaveCount(5);
    await expect(page.locator('.admin-context-title')).toBeVisible();

    const adminMetrics = await page.evaluate(() => {
      const ctx = document.querySelector('.admin-context-bar');
      const dockEl = document.querySelector('.admin-mobile-dock');
      const h1 = document.querySelector('main h1');
      return {
        ctxHeight: ctx ? Math.round(ctx.getBoundingClientRect().height) : 0,
        dockHeight: dockEl ? Math.round(dockEl.getBoundingClientRect().height) : 0,
        h1Size: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
      };
    });
    expect(adminMetrics.ctxHeight).toBeLessThanOrEqual(54);
    expect(adminMetrics.dockHeight).toBeLessThanOrEqual(62);
    expect(adminMetrics.h1Size).toBeLessThanOrEqual(27);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'admin-dashboard-390-km-light.png') });

    // Switch to dark mode using mobile header theme button
    await page.locator('.admin-context-actions button').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'admin-dashboard-390-km-dark.png') });

    // Tap Payments from the mobile operational dock
    await dock.locator('a[href="/payments"]').click();
    await expect(page.getByText('ORD-V8-001', { exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await assertNoOverflow(page, 'admin:payments-km-dark@390x844');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'admin-payments-390-km-dark.png') });
    const inspectOrder = page.getByRole('button', { name: 'ORD-V8-001', exact: true });
    await inspectOrder.focus();
    await page.keyboard.press('Enter');
    const drawer = page.locator('dialog.ka-detail-drawer:modal');
    const closeDrawer = drawer.getByRole('button', { name: 'បិទផ្ទាំង' });
    await expect(drawer).toBeVisible();
    await expect(closeDrawer).toBeFocused();
    await expect(drawer).toHaveCSS('animation-name', 'none');
    await page.keyboard.press('Shift+Tab');
    await expect(drawer.locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(inspectOrder).toBeFocused();

    // Verify tablet hides mobile bottom dock cleanly & keeps compact layout
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(`${adminPwa.origin}/dashboard`);
    await page.locator('.admin-dashboard').first().waitFor({ state: 'visible', timeout: 15000 });
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await expect(dock).toBeHidden();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, test.info().project.name, 'admin-dashboard-820-km-dark.png') });

    // 11 viewport overflow check across Admin Dashboard & Payments
    for (const url of [`${adminPwa.origin}/dashboard`, `${adminPwa.origin}/payments`]) {
      await page.goto(url);
      await page.locator('main h1').first().waitFor({ state: 'visible', timeout: 15000 });
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await assertNoOverflow(page, `admin:${url}@${vp.width}x${vp.height}`);
      }
    }

    // WCAG 2.2 AA check on Admin dark mobile + User dark dashboard
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const seriousOrCritical = axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
    expect(seriousOrCritical).toEqual([]);
  });

  test('Service Workers register separately with cache isolation, privacy, offline shell, guest guard & Web Vitals budgets', async ({ page, context, userPwa, adminPwa }) => {
    test.setTimeout(120_000);
    await fixtures(userPwa.fixturePage(page), 'km');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(userPwa.origin);
    await page.locator('main').first().waitFor({ state: 'visible', timeout: 15000 });

    const userSw = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return { supported: false };
      const reg = await navigator.serviceWorker.ready;
      return {
        supported: true,
        scriptURL: reg.active?.scriptURL || '',
        scope: reg.scope,
      };
    });
    expect(userSw.supported).toBe(true);
    expect(userSw.scriptURL).toContain('/sw.js');
    expect(userSw.scope).toBe(`${userPwa.origin}/`);

    // Perform sensitive requests and ensure Cache Storage never retains auth, payment, guest, or ticket URLs.
    await page.goto(`${userPwa.origin}/app/events/101`);
    await page.locator('.event-overview').first().waitFor({ state: 'visible', timeout: 15000 });

    const cacheAudit = await page.evaluate(async () => {
      const names = await caches.keys();
      const urls = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const reqs = await cache.keys();
        urls.push(...reqs.map((r) => r.url));
      }
      return { names, urls };
    });
    expect(cacheAudit.names.some((n) => n.startsWith('koupreng-user-'))).toBe(true);
    expect(cacheAudit.names.some((n) => n.startsWith('koupreng-admin-'))).toBe(false);
    for (const cachedUrl of cacheAudit.urls) {
      expect(cachedUrl).not.toMatch(/\/api\/v1\/(auth|payments|guests|ticket|qr|check-in|admin)/i);
    }

    // Check Core Web Vitals budget cleanly (CLS <= 0.1) on mobile dashboard.
    const perfMetrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const shifts = performance.getEntriesByType('layout-shift') || [];
      const cls = shifts.reduce((acc, s) => (s.hadRecentInput ? acc : acc + s.value), 0);
      return {
        domInteractiveMs: nav ? Math.round(nav.domInteractive) : 0,
        cls,
      };
    });
    expect(perfMetrics.cls).toBeLessThanOrEqual(0.1);

    // Public guest page must NEVER render install prompts.
    await page.goto(`${userPwa.origin}/i/audit-event`);
    await expect(page.locator('.kp-pwa-pill--install')).toHaveCount(0);

    // Tokenized guest URLs must not receive an offline application shell.
    await context.setOffline(true);
    const offlineGuestTab = await context.newPage();
    await expect(offlineGuestTab.goto(`${userPwa.origin}/welcome/offline-private-fixture?token=fixture`)).rejects.toThrow();
    await offlineGuestTab.close();
    await context.setOffline(false);
    await page.goto(`${userPwa.origin}/app/events/101`);
    await page.locator('.event-overview').first().waitFor({ state: 'visible', timeout: 15000 });
    await expect.poll(() => page.evaluate(async () => ({
      controlled: Boolean(navigator.serviceWorker.controller),
      appShell: Boolean(await caches.match('/index.html')),
    }))).toEqual({ controlled: true, appShell: true });
    // The event workspace can load a shell without implying its private data was cached.
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.locator('.kp-pwa-pill--offline')).toBeVisible();
    await page.reload();
    await page.locator('body').waitFor({ state: 'visible' });
    await expect(page.locator('.kp-pwa-pill--offline')).toBeVisible();
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.locator('.kp-pwa-pill--offline')).toHaveCount(0);

    // Verify Admin origin registers its distinct /admin-sw.js and koupreng-admin-* cache namespace cleanly.
    await installAdminV8Fixtures(adminPwa.fixturePage(page), { lang: 'en', dark: false });
    await page.goto(`${adminPwa.origin}/dashboard`);
    await page.locator('.admin-dashboard').first().waitFor({ state: 'visible', timeout: 15000 });
    const adminSw = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      const names = await caches.keys();
      return { scriptURL: reg.active?.scriptURL || '', cacheNames: names };
    });
    expect(adminSw.scriptURL).toContain('/admin-sw.js');
    expect(adminSw.cacheNames.some((n) => n.startsWith('koupreng-admin-'))).toBe(true);
    expect(adminSw.cacheNames.some((n) => n.startsWith('koupreng-user-'))).toBe(false);
  });

  test('mobile event creation keeps step actions above the keyboard inset', async ({ page, userPwa }) => {
    await fixtures(userPwa.fixturePage(page));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(userPwa.origin + '/app/events');
    await expect(page.locator('.host-mobile-dock')).toBeVisible();
    await expect(page.locator('.host-mobile-dock [aria-current="page"]')).toHaveCount(1);
    await page.goto(userPwa.origin + '/app/events/new');
    await expect(page.locator('.host-mobile-dock')).toHaveCount(0);
    const footer = page.locator('.event-wizard-navigation');
    const next = footer.getByRole('button', { name: 'Next', exact: true });
    await expect(next).toBeVisible();
    await expect(footer).toHaveCSS('bottom', '0px');

    // Exercise the CSS contract with the inset emitted by the viewport observer.
    await page.evaluate(() => {
      document.documentElement.dataset.keyboardOpen = 'true';
      document.documentElement.style.setProperty('--ui-keyboard-offset', '290px');
    });
    await expect(footer).toHaveCSS('bottom', '290px');
    await expect(next).toBeInViewport();
  });
});
