import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../apps/frontend-user/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const base = process.argv[2] || 'http://127.0.0.1:4173';
const output = path.resolve('output/engagement-elegance/after');
await fs.mkdir(output, { recursive: true });
const results = { base, browser: 'Installed Microsoft Edge, headless', started: new Date().toISOString(), viewports: [], accessibility: [], checks: [] };
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
async function accessibility(page, state) {
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
  const violations = audit.violations.map(row => ({ id: row.id, impact: row.impact, nodes: row.nodes.map(node => ({ target: node.target, reason: node.failureSummary })) }));
  results.accessibility.push({ state, violations });
  assert.deepEqual(violations, [], `Accessibility: ${state}`);
}
async function geometry(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'No horizontal document overflow');
}
try {
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.reviewLcp = 0;
      new PerformanceObserver(list => { window.reviewLcp = list.getEntries().at(-1)?.startTime || 0; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(`${base}/templates/engagement-elegance/demo`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    for (const locale of ['en', 'km']) {
      if (locale === 'km') await page.getByRole('button', { name: 'ខ្មែរ', exact: true }).click();
      await geometry(page);
      await page.screenshot({ path: path.join(output, `cover-${width}-${locale}.png`), fullPage: true });
      await accessibility(page, `cover-${width}-${locale}`);
      await page.getByRole('button', { name: locale === 'en' ? 'Open invitation' : 'បើកសំបុត្រអញ្ជើញ', exact: true }).click();
      await expect(page.locator('#ee-names')).toBeFocused();
      await expect(page.locator('#ee-program')).toBeVisible();
      await expect(page.getByRole('link', { name: locale === 'en' ? 'Get directions' : 'បើកផែនទី', exact: true })).toHaveAttribute('href', /^https:\/\/www.google.com\/maps/);
      await page.locator('.ee-photo-grid img').evaluateAll(async images => {
        for (const image of images) image.loading = 'eager';
        await Promise.all(images.map(image => image.decode().catch(() => {})));
      });
      await geometry(page);
      assert.ok(await page.locator('.kp-save-date').evaluate(node => node.getBoundingClientRect().width > 200), 'Countdown has readable width');
      await page.screenshot({ path: path.join(output, `open-${width}-${locale}.png`), fullPage: true });
      await accessibility(page, `open-${width}-${locale}`);
      if (locale === 'en' && width === 390) {
        const downloadPromise = page.waitForEvent('download');
        await page.getByRole('button', { name: 'Add to calendar', exact: true }).click();
        const download = await downloadPromise;
        const calendar = await fs.readFile(await download.path(), 'utf8');
        assert.match(calendar, /BEGIN:VEVENT/); assert.match(calendar, /DTSTART:20270214T020000Z/);
        // The live catalog can supply the seeded title instead of the static demo title.
        const unfoldedCalendar = calendar.replace(/\r\n[ \t]/g, '');
        assert.match(unfoldedCalendar, /^SUMMARY:(?:Our engagement|Engagement Elegance \/ ពិធីភ្ជាប់ពាក្យប្រណិត)\r?$/m);
        results.checks.push('Calendar downloads an ICS with the correct Phnom Penh instant.');
        const trigger = page.getByRole('button', { name: 'View photo 1', exact: true });
        await trigger.click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.getByRole('button', { name: /Next photo/ }).click();
        await expect(page.getByRole('dialog')).toContainText('2 / 3');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(trigger).toBeFocused();
        results.checks.push('Gallery opens, navigates, closes with Escape, and restores focus.');
      }
      await page.getByRole('button', { name: locale === 'en' ? 'Replay the invitation' : 'មើលគម្របម្ដងទៀត', exact: true }).click();
      await expect(page.getByRole('button', { name: locale === 'en' ? 'Open invitation' : 'បើកសំបុត្រអញ្ជើញ', exact: true })).toBeFocused();
    }
    results.viewports.push({ width, height: page.viewportSize().height, locales: ['en', 'km'], overflow: false,
      labLcpMs: await page.evaluate(() => Math.round(window.reviewLcp)),
      transferBytes: await page.evaluate(() => performance.getEntriesByType('resource').reduce((sum, item) => sum + item.transferSize, 0)) });
    await context.close();
  }

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${base}/templates/engagement-elegance/demo`);
  await page.getByRole('button', { name: 'Open invitation', exact: true }).click();
  await expect(page.locator('.ee-cover.is-opening')).toBeVisible();
  await expect(page.locator('#ee-names')).toBeFocused();
  results.checks.push('Animated opening completes and transfers focus to the invitation.');

  const sessionId = 'engagement-review-session-123456789';
  const previewUrl = `${base}/templates/engagement-elegance/preview?previewSession=${sessionId}&previewOrigin=${encodeURIComponent(new URL(base).origin)}`;
  await page.route('**/__engagement_review', route => route.fulfill({ contentType: 'text/html', body: `<script>window.reviewMessages=[];addEventListener('message',event=>window.reviewMessages.push(event.data));</script><iframe title="Review preview" style="width:360px;height:780px;border:0" src="${previewUrl.replaceAll('&', '&amp;')}"></iframe>` }));
  await page.goto(`${base}/__engagement_review`);
  await page.waitForFunction(() => window.reviewMessages.some(message => message.type === 'PREVIEW_READY'));
  const frame = page.frameLocator('iframe');
  const send = async message => page.evaluate(({ message, origin }) => document.querySelector('iframe').contentWindow.postMessage(message, origin), { message, origin: new URL(base).origin });
  await send({ type: 'TOGGLE_GATE', sessionId, open: true });
  await expect(frame.locator('#ee-names')).toBeVisible();
  await send({ type: 'LIVE_PREVIEW_SYNC', sessionId: 'wrong-preview-session-123456789', data: { groomName: 'Untrusted name' } });
  await expect(frame.locator('#ee-names')).not.toContainText('Untrusted name');
  await send({ type: 'LIVE_PREVIEW_SYNC', sessionId, data: { groomName: 'First participant with a long name', brideName: 'Second participant with a long name', invitationTitle: 'Our saved engagement', languageMode: 'EN', messageText: '', coverImage: '', coverBackgroundImage: '', musicUrl: '', photos: [], schedule: [], enabledSections: { schedule: false, gallery: false, countdown: false, rsvp: false }, venueName: 'Our saved venue' } });
  await expect(frame.locator('#ee-names')).toContainText('First participant with a long name');
  await expect(frame.locator('#ee-names')).not.toContainText('Dara');
  await expect(frame.locator('.ee-photo-grid')).toHaveCount(0);
  await expect(frame.locator('#ee-rsvp')).toHaveCount(0);
  await expect(frame.locator('audio')).toHaveCount(0);
  await send({ type: 'TOGGLE_GATE', sessionId, open: false });
  await expect(frame.locator('.ee-cover')).toBeVisible();
  await send({ type: 'TOGGLE_GATE', sessionId, open: true });
  await expect(frame.locator('#ee-names')).toBeVisible();
  const iframe = page.frames().find(item => item.url().includes('/templates/engagement-elegance/preview'));
  assert.equal(await iframe.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Long names reflow in the embedded preview');
  results.checks.push('Trusted iframe sync updates authored fields, clears media, and toggles the cover; a wrong session is ignored.');
  await context.close();
  assert.deepEqual(errors, []);
  results.pageErrors = errors;
  results.passed = true;
} catch (error) {
  results.passed = false; results.error = String(error.stack || error); results.pageErrors = errors;
  process.exitCode = 1;
} finally {
  results.finished = new Date().toISOString();
  await fs.writeFile(path.join(output, 'browser-review.json'), `${JSON.stringify(results, null, 2)}\n`);
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
