import { test, expect } from '@playwright/test';
import process from 'node:process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { installUxFixtures } from './support/uxFixtures';
import { signatureFixtures } from './support/signatureFixtures';
import { fixtures as studioFixtures } from './support/studioFixtures';
import { chooseStudioSection } from './support/studioNavigationActions';

const stage = process.env.V53_STAGE || 'after';
const outRoot = `../../output/v53-audit/${stage}`;

async function setPreferences(page, lang, theme) {
  await page.addInitScript(({ l, t }) => {
    localStorage.setItem('koupreng.lang', l);
    localStorage.setItem('koupreng.colorMode', t);
  }, { l: lang, t: theme });
}

test('capture V5.3 visual matrix and throttled hero metrics', async ({ browser }) => {
  test.setTimeout(240000);
  const baseURL = process.env.SIGNATURE_URL || 'http://127.0.0.1:4177';
  await mkdir(outRoot, { recursive: true });
  const captures = [];

  const shoot = async (page, name, fullPage = true) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const file = `${name}.png`;
    await page.screenshot({ path: `${outRoot}/${file}`, fullPage, animations: 'disabled' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    captures.push({ name, file, path: new URL(page.url()).pathname, viewport: page.viewportSize(), overflow });
  };

  // 1. Public marketing routes: EN Light 1440 + KM Dark 390
  for (const [lang, theme, width, height] of [['en', 'light', 1440, 1000], ['km', 'dark', 390, 844]]) {
    const ctx = await browser.newContext({ baseURL, viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await setPreferences(page, lang, theme);
    await installUxFixtures(page, lang, { preservePreferences: true });

    for (const [slug, route] of [['home', '/'], ['templates', '/templates'], ['pricing', '/pricing'], ['contact', '/contact']]) {
      await page.goto(route);
      await expect(page.locator('main').first()).toBeVisible();
      if (slug === 'home') {
        await expect(page.locator('.public-demo-device iframe.is-ready')).toBeAttached({ timeout: 25000 });
      }
      for (const img of await page.locator('.kp-design-card .kp-first-page-poster').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect(img).toHaveJSProperty('complete', true);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await shoot(page, `${slug}-${lang}-${theme}-${width}`);
    }
    expect(errors).toEqual([]);
    await ctx.close();
  }

  // 2. Host Dashboard & Operational routes
  {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await setPreferences(page, 'en', 'light');
    await signatureFixtures(page, { lang: 'en' });
    for (const [slug, sub] of [['dashboard', ''], ['gifts', 'gifts'], ['delivery', 'delivery'], ['seating', 'seating'], ['settings', 'settings']]) {
      await page.goto(`/app/events/101/${sub}`);
      await expect(page.locator('h1').first()).toBeVisible();
      if (slug === 'dashboard') {
        await expect(page.locator('.kp-chart-canvas svg').first()).toBeVisible({ timeout: 15000 });
      }
      await shoot(page, `${slug}-en-light-1440`);
      if (slug === 'dashboard') {
        await page.setViewportSize({ width: 768, height: 1000 });
        await shoot(page, 'dashboard-en-light-768');
        await page.setViewportSize({ width: 1440, height: 1000 });
      }
    }
    expect(errors).toEqual([]);
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await setPreferences(page, 'km', 'dark');
    await signatureFixtures(page, { lang: 'km' });
    await page.goto('/app/events/101');
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('.kp-chart-canvas svg').first()).toBeVisible({ timeout: 15000 });
    await shoot(page, 'dashboard-km-dark-390');
    await ctx.close();
  }

  // 3. Invitation Studio (EN Light 1440 + EN Dark 1440)
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await setPreferences(page, 'en', theme);
    await studioFixtures(page, 'en', { template: { id: 10, code: 'khmer-floral-gold', name: 'Khmer Floral Gold', status: 'ACTIVE', supportedEventTypes: ['WEDDING'] } });
    await page.goto('/app/events/101/invitation');
    await expect(page.frameLocator('iframe').locator('.kfg-invitation')).toBeVisible({ timeout: 25000 });
    await chooseStudioSection(page, 'designCover');
    await shoot(page, `studio-designCover-en-${theme}-1440`, false);
    await ctx.close();
  }

  // 4. Event Creation Wizard Steps 1, 4, 5
  {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await setPreferences(page, 'en', 'light');
    await installUxFixtures(page, 'en', { preservePreferences: true });
    await page.goto('/app/events/new');
    await expect(page.locator('#step-1-type h2')).toBeVisible({ timeout: 15000 });
    await shoot(page, 'wizard-step1-en-light-1440', false);

    await page.getByRole('button', { name: 'Wedding', exact: true }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByLabel(/Event title/).fill('Sokha & Dara Wedding');
    await page.getByLabel(/Groom name/).fill('Sokha');
    await page.getByLabel(/Bride name/).fill('Dara');
    await page.locator('#event-photo-input').setInputFiles({
      name: 'couple.webp',
      mimeType: 'image/webp',
      buffer: await readFile(new URL('../../public/images/wedding/couple-hero-meadow.webp', import.meta.url)),
    });
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByLabel(/Event date/).fill('2027-12-20');
    await page.getByLabel(/Event time/).fill('17:30');
    await page.getByLabel('Venue', { exact: true }).fill('Phnom Penh');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.locator('#step-4-design h2')).toBeVisible();
    await page.getByRole('button', { name: /^(Select|Selected) Event Essential$/ }).click();
    await shoot(page, 'wizard-step4-en-light-1440', false);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.locator('#step-5-review h2')).toBeVisible();
    await shoot(page, 'wizard-step5-en-light-1440', false);
    await ctx.close();
  }

  // 5. Throttled Hero performance check (1440 + 390)
  const perfSamples = [];
  for (const width of [1440, 390]) {
    const ctx = await browser.newContext({ baseURL, viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await installUxFixtures(page, 'en', { preservePreferences: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 5000000 / 8, uploadThroughput: 1000000 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.heroMetrics = { cls: 0, longTasks: [] };
      new PerformanceObserver((list) => {
        for (const row of list.getEntries()) if (!row.hadRecentInput) window.heroMetrics.cls += row.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        window.heroMetrics.longTasks.push(...list.getEntries().map((row) => ({ duration: row.duration, startTime: row.startTime })));
      }).observe({ type: 'longtask', buffered: true });
    });
    const start = performance.now();
    await page.goto('/');
    await expect(page.locator('.public-demo-device iframe.is-ready')).toBeAttached({ timeout: 60000 });
    const readyMs = Math.round(performance.now() - start);
    const metrics = await page.evaluate(() => ({ ...window.heroMetrics }));
    expect(errors).toEqual([]);
    perfSamples.push({ stage, width, readyMs, cls: metrics.cls, longTaskCount: metrics.longTasks.length, errors });
    await ctx.close();
  }

  await writeFile(`${outRoot}/manifest.json`, JSON.stringify({ stage, captures, perfSamples }, null, 2));
});
