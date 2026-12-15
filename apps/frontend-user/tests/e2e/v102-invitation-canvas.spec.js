import { expect, test } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { DEMO_EVENT_MENU_V1 } from '../../src/features/templates/data/khmerWeddingDemoV10';
import { phase8Content } from './support/phase8Fixtures';

const BUILT_IN_WEDDINGS = [
  'khmer-celestial', 'khmer-floral-gold', 'royal-garden-cinematic', 'silk-heritage',
  'the-digital-yes-wedding', 'emerald-canva-luxe-wedding', 'withjoy-modern-portal',
  'bliss-editorial-wedding', 'khmer-golden-canva-inspired-wedding',
];
const CREATIVE_WEDDINGS = [
  ['creative-botanical-heritage', 62, 'royal_botanical_heritage'],
  ['creative-pink-palace-editorial', 63, 'pink_palace_editorial'],
];
const CATALOG_URL = process.env.V102_CATALOG_URL;
const CAPTURE = process.env.V102_CAPTURE === '1';
const WIDTHS = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920];
const EVIDENCE = path.resolve(process.env.V102_EVIDENCE_DIR || '../../output/playwright/v102');
const CANVAS = '[data-invitation-canvas]';
const CLOSING = '[data-mandatory-closing]';
const OLD_SECTIONS = '[data-tx-section=guestQr], [data-section-key=guestQr], [data-preview-section=memories], [data-creative-type=GALLERY]';
const OPEN = '.ci-open, .kfg-open, .sh-button.sh-button-light, .rg-open, .rg-royal-open, .kc-opening__cta-button, .bliss-opening__turn, .tdy-flap-top, .ck-cover__open, .tx-gate__button';

async function readCatalog(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
  return (await response.json()).data;
}

const catalog = new Map();
for (const [code, id, file] of CREATIVE_WEDDINGS) {
  const sql = await readFile(new URL(`../../../backend/src/main/resources/db/migration/V${id}__publish_${file}.sql`, import.meta.url), 'utf8');
  const [, json] = sql.match(/SET @\w+ = '([\s\S]*?)';\s*\r?\n/);
  catalog.set(code, { id, code, name: code, status: 'ACTIVE', creativeVersionId: id, creativeDocument: JSON.parse(json.replaceAll("''", "'")) });
}
catalog.set('koupreng-demo-wedding', { id: 22, code: 'koupreng-demo-wedding', name: 'Koupreng Demo Wedding', status: 'ACTIVE' });
if (CATALOG_URL) {
  const activeWeddings = (await readCatalog(CATALOG_URL)).filter(item => item.status === 'ACTIVE'
    && !/housewarming|engagement|birthday|anniversary/i.test(`${item.category} ${item.code}`));
  for (const item of activeWeddings) catalog.set(item.code, await readCatalog(`${CATALOG_URL}/slug/${item.code}`));
}

async function openInvitation(page, code) {
  const record = catalog.get(code);
  await page.route(`**/api/v1/templates/slug/${code}`, route => record
    ? route.fulfill({ json: { data: record } })
    : route.fulfill({ status: 503, json: { message: 'Use the native registry fallback' } }));
  await page.goto(`/templates/${code}`, { waitUntil: 'domcontentloaded' });
  const closing = page.locator(CLOSING);
  const button = page.locator(OPEN).filter({ visible: true }).first();
  const openByName = page.getByRole('button', { name: /open|បើក|turn the page/i }).filter({ visible: true }).first();
  await button.or(closing).or(openByName).first().waitFor();
  if (!await closing.isVisible()) {
    await (await button.isVisible() ? button : openByName).click();
    const seal = page.locator('[aria-label*="Tap to open"]');
    if (!await closing.isVisible() && await seal.isVisible()) await seal.click();
  }
  await expect(closing).toBeVisible();
  const read = page.locator('.tx-stage--hero-locked .tx-hero__scroll');
  if (await read.isVisible()) await read.click();
  await expect(read).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

async function measure(page) {
  return page.locator(CANVAS).evaluate(canvas => {
    const box = canvas.getBoundingClientRect();
    const finish = canvas.querySelector('[data-mandatory-closing]');
    const gift = canvas.querySelector('[data-demo-wedding-gift]')
      || canvas.querySelector('[data-tx-section=gift], [data-ck-section=gift], [data-creative-type=BANK_QR]');
    const wishes = [...canvas.querySelectorAll('[data-tx-section=wishes]')].at(-1);
    const sectionSelector = 'section, [data-tx-section], [data-creative-node], [data-ck-section], .rg-section, .sh-section';
    const sections = [...canvas.querySelectorAll(sectionSelector)].filter(section => section.getClientRects().length);
    const frameNodes = [...canvas.querySelectorAll('[data-invitation-frame]')];
    const end = finish?.getBoundingClientRect();
    const overflowed = sections.filter(section => {
      const rect = section.getBoundingClientRect();
      return rect.left < box.left - 2 || rect.right > box.right + 2 || rect.bottom > box.bottom + 2;
    }).map(section => section.id || section.dataset.txSection || section.className);
    const clipped = [];
    for (let parent = finish?.parentElement; parent; parent = parent.parentElement) {
      if (end && ['hidden', 'clip', 'auto', 'scroll'].includes(getComputedStyle(parent).overflowY)
        && parent !== document.documentElement && parent.getBoundingClientRect().bottom < end.bottom - 2) clipped.push(parent.className);
      if (parent === canvas) break;
    }
    const overlaps = [];
    const previousByParent = new Map();
    for (const section of sections) {
      if (['absolute', 'fixed', 'sticky'].includes(getComputedStyle(section).position)) continue;
      const previous = previousByParent.get(section.parentElement);
      previousByParent.set(section.parentElement, section);
      if (!previous) continue;
      const first = previous.getBoundingClientRect();
      const second = section.getBoundingClientRect();
      if (Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > 3
        && Math.min(first.right, second.right) - Math.max(first.left, second.left) > 3) {
        overlaps.push([previous.id || previous.className, section.id || section.className]);
      }
    }
    return {
      width: innerWidth,
      canvasHeight: Math.round(box.height),
      overflow: document.documentElement.scrollWidth - innerWidth,
      closingContained: Boolean(end && end.bottom <= box.bottom + 2 && end.left >= box.left - 2 && end.right <= box.right + 2),
      giftToWishes: gift && wishes ? Math.round(wishes.getBoundingClientRect().top - gift.getBoundingClientRect().bottom) : null,
      wishesToClosing: wishes && end ? Math.round(end.top - wishes.getBoundingClientRect().bottom) : null,
      overflowed,
      clipped,
      overlaps,
      frameCoverage: frameNodes.map(frame => {
        const rect = frame.getBoundingClientRect();
        const style = getComputedStyle(frame);
        return { start: Math.round(rect.top - box.top), end: Math.round(box.bottom - rect.bottom),
          inlineCoverage: Math.round(rect.width - box.width), artwork: style.borderImageSource !== 'none'
            || style.backgroundImage !== 'none' || Boolean(frame.querySelector('[data-slot=paper]')) };
      }),
    };
  });
}

test.use({ reducedMotion: 'reduce' });
for (const code of new Set([...catalog.keys(), ...BUILT_IN_WEDDINGS])) {
  test(`${code} canvas and ending stay intact across twelve widths`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 900 });
    await openInvitation(page, code);
    await expect(page.locator(OLD_SECTIONS)).toHaveCount(0);
    await expect(page.locator('[data-demo-wedding-gift]')).toHaveCount(1);
    await expect(page.locator('#menu .kp-menu-period-pill')).toHaveCount(2);
    const closing = page.locator(CLOSING);
    await closing.evaluate(element => element.scrollIntoView({ behavior: 'instant', block: 'end' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const dir = path.join(EVIDENCE, 'checks', code);
    await mkdir(dir, { recursive: true });
    const numbers = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.evaluate(() => document.fonts.ready);
      const actual = await measure(page);
      expect.soft(actual.overflow, `${code} overflow at ${width}`).toBeLessThanOrEqual(2);
      expect.soft(actual.closingContained, `${code} closing at ${width}`).toBe(true);
      expect.soft(actual.giftToWishes, `${code} Gift to Wishes at ${width}`).toBeGreaterThanOrEqual(-2);
      expect.soft(actual.giftToWishes, `${code} Gift to Wishes at ${width}`).toBeLessThanOrEqual(96);
      expect.soft(actual.wishesToClosing, `${code} Wishes to closing at ${width}`).toBeGreaterThanOrEqual(-2);
      expect.soft(actual.wishesToClosing, `${code} Wishes to closing at ${width}`).toBeLessThanOrEqual(80);
      expect.soft(actual.overflowed, `${code} sections at ${width}`).toEqual([]);
      expect.soft(actual.clipped, `${code} clipping at ${width}`).toEqual([]);
      expect.soft(actual.overlaps, `${code} overlapping sibling sections at ${width}`).toEqual([]);
      if (code.startsWith('creative-') || code === 'royal-garden-cinematic') expect.soft(actual.frameCoverage.length).toBeGreaterThanOrEqual(1);
      for (const frame of actual.frameCoverage) {
        expect.soft(Math.abs(frame.start)).toBeLessThanOrEqual(2);
        expect.soft(Math.abs(frame.end)).toBeLessThanOrEqual(2);
        expect.soft(Math.abs(frame.inlineCoverage)).toBeLessThanOrEqual(2);
        expect.soft(frame.artwork).toBe(true);
      }
      numbers.push(actual);
      if (CAPTURE && [390, 1440].includes(width)) {
        await page.evaluate(async () => {
          const images = [...document.querySelectorAll('[data-invitation-canvas] img')];
          for (const image of images) image.loading = 'eager';
          await Promise.allSettled(images.map(image => image.decode()));
        });
        await page.screenshot({ path: path.join(dir, `${width}-full.png`), fullPage: true, animations: 'disabled' });
        await closing.screenshot({ path: path.join(dir, `${width}-closing.png`), animations: 'disabled' });
      }
    }
    await writeFile(path.join(dir, 'geometry.json'), JSON.stringify(numbers, null, 2));
  });
}

for (const code of ['creative-botanical-heritage', 'khmer-golden-canva-inspired-wedding']) {
  test(`${code} published canvas grows for mixed-language content and guest wishes`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 900 });
    const words = 'សូមជូនពរឱ្យគូស្វាមីភរិយាមានសុភមង្គល និងអរគុណចំពោះការអញ្ជើញ។';
    const longText = `${words} Welcome to the evening ceremony. `.repeat(8);
    const slug = 'v102-layout-fixture';
    const portrait = '/templates/silk-heritage/portrait.webp';
    const landscape = '/templates/royal-garden/v4/pich-pisey/photo-08-1280.webp';
    const qrUrl = '/v102-fixture-gift.png';
    const qr = await readFile(new URL('./support/fixtures/ticket-qr.png', import.meta.url));
    const record = catalog.get(code) || { code, id: 5, status: 'ACTIVE' };
    let expanded = false;
    const publicReply = () => ({ id: 221, slug, title: 'ពិធីមង្គលការ / Wedding ceremony', status: 'PUBLISHED', eventType: 'WEDDING',
      templateCode: code, templateId: record.id, creativeVersionId: record.creativeVersionId, creativeDocument: record.creativeDocument,
      eventDate: '2027-12-05', eventTime: '17:30', venueName: 'សាលមង្គល / Celebration Hall', coverUrl: portrait, languageMode: 'KH',
      groomName: 'សុខ ដារ៉ា', brideName: 'កែវ ធីតា', gallery: [{ src: portrait, alt: 'Fixture portrait' }, { src: landscape, alt: 'Fixture landscape' }],
      enabledSections: JSON.stringify({ gift: true, gallery: true, memories: true, wishes: true, rsvp: true, schedule: true, map: true }),
      contentJson: JSON.stringify({ ...phase8Content, title: expanded ? words.repeat(2) : 'សិរីមង្គលអាពាហ៍ពិពាហ៍',
        messageText: expanded ? longText : words, thankYouText: expanded ? longText : words,
        khqrDollar: { qrUrl, accountNumber: 'Fixture account' },
        eventMenuV1: { ...DEMO_EVENT_MENU_V1, items: DEMO_EVENT_MENU_V1.items.slice(0, expanded ? undefined : 4) },
        schedule: expanded ? phase8Content.schedule.map(item => ({ ...item, description: longText })) : phase8Content.schedule }),
      designJson: JSON.stringify({ fontKhmer: expanded ? 'Kantumruy Pro' : 'Battambang' }) });
    await page.route('**/v102-fixture-gift.png', route => route.fulfill({ contentType: 'image/png', body: qr }));
    await page.route('**/api/v1/**', route => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === `/api/v1/public/invitations/${slug}`) return route.fulfill({ json: { data: publicReply() } });
      if (pathname.endsWith(`/${slug}/wishes`)) return route.fulfill({ json: { data: Array.from({ length: expanded ? 6 : 1 }, (_, index) => ({
        id: index + 1, guestName: `ភ្ញៀវ ${index + 1}`, message: expanded ? longText : words,
      })) } });
      if (pathname.endsWith(`/${slug}/memories`)) return route.fulfill({ json: { data: { items: [{ id: 1, caption: 'Approved fixture memory' }], totalPages: 1 } } });
      if (pathname.endsWith(`/${slug}/memories/1/content`)) return route.fulfill({ status: 302, headers: { location: portrait } });
      if (pathname === '/api/v1/templates') return route.fulfill({ json: { data: [record] } });
      if (pathname.endsWith(`/slug/${code}`)) return route.fulfill({ json: { data: record } });
      if (pathname.endsWith('/media')) return route.fulfill({ json: { data: {} } });
      return route.fulfill({ json: { data: [] } });
    });

    let shortHeight;
    for (const longer of [false, true]) {
      expanded = longer;
      await page.goto(`/w/${slug}?lang=km`, { waitUntil: 'domcontentloaded' });
      const closing = page.locator(CLOSING);
      const start = page.locator(OPEN).filter({ visible: true }).first();
      const openByName = page.getByRole('button', { name: /open|បើក/i }).filter({ visible: true }).first();
      await start.or(closing).or(openByName).first().waitFor();
      if (!await closing.isVisible()) await (await start.isVisible() ? start : openByName).click();
      await expect(closing).toBeVisible();
      await expect(page.locator('.kp-v10-wish-card')).toHaveCount(expanded ? 6 : 1);
      await expect(page.locator('[data-preview-section=memories]').getByText('Approved fixture memory')).toBeVisible();
      await expect(page.locator('[data-program-item-id]').first()).toBeVisible();
      await expect(page.locator('[data-menu-item-id]').first()).toBeVisible();
      await expect(page.locator(`img[src="${qrUrl}"]`).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.locator(`img[src="${qrUrl}"]`).first().evaluate(image => { image.loading = 'eager'; return image.decode(); });
      const actual = await measure(page);
      expect(actual.closingContained).toBe(true);
      expect(actual.clipped).toEqual([]);
      expect(actual.overflow).toBeLessThanOrEqual(2);
      if (!expanded) shortHeight = actual.canvasHeight;
      else {
        expect(actual.canvasHeight).toBeGreaterThan(shortHeight + 400);
        expect(actual.wishesToClosing).toBeLessThanOrEqual(80);
        const dir = path.join(EVIDENCE, 'content-variation', code);
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, 'geometry.json'), JSON.stringify({ shortHeight, ...actual }, null, 2));
        await closing.scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(dir, '390-published-ending.png'), animations: 'disabled' });
      }
    }
  });
}
