import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { openPhase06Fixture } from '../../apps/frontend-user/tests/e2e/support/phase06Fixtures.js';

const require = createRequire(new URL('../../apps/frontend-user/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const stage = process.argv[2] || 'after';
const directory = new URL(`../../docs/qa/evidence/${stage === 'balance' ? 'invitation-balance' : 'invitation-categories'}/`, import.meta.url);
const screenshotStyle = '.kp-marketing-shell > header, .host-skip-link { visibility: hidden !important; }';
await mkdir(directory, { recursive: true });
const templates = [
  ...['khmer-floral-gold', 'khmer-celestial', 'royal-garden-cinematic', 'silk-heritage', 'emerald-canva-luxe-wedding'].map((code, i) => ({
    id: 30 + i, code, name: code, status: 'ACTIVE', featured: true, sortOrder: i,
    supportedEventTypes: ['WEDDING'], category: 'TRADITIONAL', premium: true,
  })),
  { id: 40, code: 'engagement-elegance', name: 'Engagement Elegance', status: 'ACTIVE', supportedEventTypes: ['ENGAGEMENT'], category: 'MODERN' },
  { id: 41, code: 'birthday-fixture', name: 'Birthday Celebration', status: 'ACTIVE', supportedEventTypes: ['BIRTHDAY'], category: 'MODERN', thumbnailUrl: '/images/wedding/couple-studio-cake.webp' },
  { id: 42, code: 'housewarming-golden-residence', name: 'Golden Residence', status: 'ACTIVE', supportedEventTypes: ['HOUSEWARMING'], category: 'TRADITIONAL' },
];
// Use the installed Chrome channel when the Playwright-managed revision is absent.
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  if (stage === 'balance') {
    for (const lang of ['en', 'km']) {
      const context = await browser.newContext({ reducedMotion: 'reduce' });
      await context.addInitScript(lang => localStorage.setItem('koupreng.lang', lang), lang);
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:5173/');
      const collection = page.locator('.kp-collection');
      await expect(collection.locator('.kp-design-card')).toHaveCount(4);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 390, 600, 639, 640, 768, 1024, 1199, 1200, 1440, 1920]) {
        await page.setViewportSize({ width, height: 1080 });
        await collection.scrollIntoViewIfNeeded();
        const cards = await collection.locator('.kp-design-card').evaluateAll(els => els.map(el => ({
          top: el.getBoundingClientRect().top, height: el.getBoundingClientRect().height,
          actions: el.querySelector('.kp-design-actions').getBoundingClientRect().top,
          overflow: el.scrollWidth > el.clientWidth + 1,
        })));
        expect(cards.some(card => card.overflow)).toBe(false);
        for (const card of cards) {
          const row = cards.filter(peer => Math.abs(peer.top - card.top) < 1);
          expect(Math.max(...row.map(peer => peer.height)) - Math.min(...row.map(peer => peer.height))).toBeLessThan(1);
          expect(Math.max(...row.map(peer => peer.actions)) - Math.min(...row.map(peer => peer.actions))).toBeLessThan(1);
        }
        results.push({ lang, width, aligned: true, cards });
        if ([390, 768, 1440, 1920].includes(width)) await collection.screenshot({ path: fileURLToPath(new URL(`after-${lang}-${width}.png`, directory)), style: screenshotStyle });
        if (width === 1440) {
          const violations = (await new AxeBuilder({ page }).include('.kp-collection').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()).violations;
          expect(violations).toEqual([]);
        }
      }
      await context.close();
    }
  } else if (stage === 'live') {
    for (const lang of ['en', 'km']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
      await context.addInitScript(lang => localStorage.setItem('koupreng.lang', lang), lang);
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:5173/');
      const collection = page.locator('.kp-collection');
      await expect(collection.locator('.kp-design-card')).toHaveCount(4);
      const birthday = collection.getByRole('button', { name: lang === 'en' ? 'Birthday' : 'ខួបកំណើត', exact: true });
      await birthday.click();
      await expect(collection.locator('[data-template="event-essential"]')).toHaveCount(1);
      await expect(collection.locator('.kp-design-card')).toHaveCount(1);
      await collection.locator('.kp-section-heading a').click();
      await expect(page).toHaveURL(/\/templates\?eventType=BIRTHDAY$/);
      await expect(page.locator('.kp-public-catalog [data-template="event-essential"]')).toHaveCount(1);
      await page.goto('http://127.0.0.1:5173/');
      await expect(collection.locator('.kp-design-card')).toHaveCount(4);
      await expect(collection.locator('[data-template="engagement-elegance"] img')).toBeVisible();
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await collection.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        await collection.screenshot({ path: fileURLToPath(new URL(`live-${lang}-${width}.png`, directory)), style: screenshotStyle });
      }
      results.push({ lang, birthdayTemplate: 'event-essential', catalogHandoff: 'passed', engagementPoster: 'visible' });
      await context.close();
    }
  } else {
  for (const lang of stage === 'before' ? ['en'] : ['en', 'km']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openPhase06Fixture(page, 'home', { lang, anonymous: true });
    await page.route('**/api/v1/templates', route => route.fulfill({ json: { data: templates } }));
    await page.goto('http://127.0.0.1:4173/');
    const collection = page.locator('.kp-collection');
    await expect(collection.locator('.kp-design-card')).toHaveCount(4);
    await page.evaluate(() => document.fonts.ready);
    const row = { lang, heading: await collection.locator('h2').innerText(), templates: await collection.locator('[data-template]').evaluateAll(els => els.map(e => e.dataset.template)), widths: [] };
    if (stage === 'after') {
      for (const identity of ['khmer-floral-gold', 'housewarming-golden-residence', 'engagement-elegance', 'birthday-fixture']) {
        await expect(collection.locator(`[data-template="${identity}"]`)).toHaveCount(1);
      }
      const eventGroup = collection.getByRole('group');
      const engagement = eventGroup.getByRole('button', { name: lang === 'en' ? 'Engagement' : 'ភ្ជាប់ពាក្យ', exact: true });
      await engagement.focus();
      await page.keyboard.press('Enter');
      await expect(engagement).toHaveAttribute('aria-pressed', 'true');
      await expect(collection.locator('.kp-design-card')).toHaveCount(1);
      await expect(collection.locator('[data-template="engagement-elegance"]')).toHaveCount(1);
      await expect(collection.locator('.kp-section-heading a')).toHaveAttribute('href', '/templates?eventType=ENGAGEMENT');
      await eventGroup.getByRole('button', { name: lang === 'en' ? 'All Events' : 'គ្រប់កម្មវិធី', exact: true }).click();
      await collection.getByRole('button', { name: /Show more designs|បង្ហាញគំរូបន្ថែម/ }).click();
      await expect(collection.locator('.kp-design-card')).toHaveCount(8);
      await page.reload();
      await expect(collection.locator('.kp-design-card')).toHaveCount(4);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await collection.scrollIntoViewIfNeeded();
        const overflow = await collection.evaluate(el => el.scrollWidth > el.clientWidth + 1);
        expect(overflow).toBe(false);
        const violations = (await new AxeBuilder({ page }).include('.kp-collection').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations;
        expect(violations).toEqual([]);
        row.widths.push({ width, overflow, axeViolations: violations.length });
        if (width !== 320) await collection.screenshot({ path: fileURLToPath(new URL(`${stage}-${lang}-${width}.png`, directory)), style: screenshotStyle });
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.evaluate(() => { document.documentElement.dataset.colorMode = 'dark'; });
      const darkViolations = (await new AxeBuilder({ page }).include('.kp-collection-categories').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()).violations;
      expect(darkViolations).toEqual([]);
      row.darkCategoryViolations = darkViolations.length;
      await collection.screenshot({ path: fileURLToPath(new URL(`${stage}-${lang}-dark-1440.png`, directory)), style: screenshotStyle });
    } else {
      await collection.scrollIntoViewIfNeeded();
      await collection.screenshot({ path: fileURLToPath(new URL('before-en-1440.png', directory)), style: screenshotStyle });
    }
    results.push(row);
    await context.close();
  }
  }
} finally {
  await browser.close();
  await writeFile(new URL(`${stage}-results.json`, directory), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
