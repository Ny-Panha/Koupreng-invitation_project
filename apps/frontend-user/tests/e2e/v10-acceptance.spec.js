import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import jsQR from 'jsqr';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fixtures } from './support/studioFixtures.js';

const WEDDING_TEMPLATES = [
  'khmer-celestial', 'khmer-floral-gold', 'royal-garden-cinematic', 'silk-heritage',
  'the-digital-yes-wedding', 'emerald-canva-luxe-wedding', 'withjoy-modern-portal',
  'bliss-editorial-wedding', 'khmer-golden-canva-inspired-wedding',
  'creative-botanical-heritage', 'creative-pink-palace-editorial',
];

const CREATIVE_RECORDS = {
  'creative-botanical-heritage': ['V62__publish_royal_botanical_heritage.sql', 'Royal Botanical Heritage'],
  'creative-pink-palace-editorial': ['V63__publish_pink_palace_editorial.sql', 'Pink Palace Editorial'],
};

const WIDTHS = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920];
const EVIDENCE = path.resolve(process.env.V10_EVIDENCE_DIR || '../../output/playwright/v101');

async function loadCreativeCatalog(page) {
  for (const [code, [file, name]] of Object.entries(CREATIVE_RECORDS)) {
    const sql = await readFile(new URL(`../../../backend/src/main/resources/db/migration/${file}`, import.meta.url), 'utf8');
    const [, json] = sql.match(/SET @\w+ = '([\s\S]*?)';\s*\r?\n/);
    const document = JSON.parse(json.replaceAll("''", "'"));
    const id = code.includes('palace') ? 63 : 62;
    await page.route(`**/api/v1/templates/slug/${code}`, route => route.fulfill({
      json: { data: { id, code, name, category: 'WEDDING', status: 'ACTIVE', creativeVersionId: id, creativeDocument: document } },
    }));
  }
}

async function capture(page, filename, locator) {
  const target = path.join(EVIDENCE, filename);
  if (locator) await locator.screenshot({ path: target, animations: 'disabled', timeout: 15000 });
  else await page.screenshot({ path: target, fullPage: true, animations: 'disabled', timeout: 45000 });
}

async function noOverflow(page) {
  return page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
}

test.use({ reducedMotion: 'reduce' });
test.beforeAll(async () => mkdir(EVIDENCE, { recursive: true }));

for (const code of WEDDING_TEMPLATES) {
  test(`V10.1 ${code} mobile and desktop invitation`, async ({ page }) => {
    test.setTimeout(120000);
    await loadCreativeCatalog(page);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [width, language] of [[390, 'km'], [1440, 'en']]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/templates/${code}/preview?embed=true&open=true&lang=${language}`);
      const closing = page.locator('[data-mandatory-closing="true"]');
      const gift = page.locator('[data-demo-wedding-gift]');
      const wishes = page.locator('[data-tx-section=wishes]').last();
      const menu = page.locator('#menu');
      await expect(closing).toBeVisible({ timeout: 18000 });
      await expect(closing.locator('.kp-v10-closing-message, .kp-v10-closing-message-en, .kp-v10-closing-apology')).toHaveCount(0);
      await expect(gift).toHaveCount(1);
      await expect(wishes).toBeVisible();
      await expect(page.locator('[data-tx-section=guestQr], [data-section-key=guestQr], [data-preview-section=memories], [data-creative-type=GALLERY]')).toHaveCount(0);
      await expect(closing).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(closing).toHaveCSS('background-image', 'none');
      await expect(closing).toHaveCSS('border-top-width', '0px');
      await expect(closing.locator('.kp-v10-closing-frame')).toHaveCSS('background-image', 'none');
      const socials = await closing.locator('.kp-v10-closing-socials a').evaluateAll(anchors => anchors.map(anchor => {
        const { width, height } = anchor.getBoundingClientRect();
        const style = getComputedStyle(anchor);
        return { background: style.backgroundColor, backgroundImage: style.backgroundImage, width, height };
      }));
      expect(socials).toHaveLength(4);
      for (const social of socials) {
        expect(social.background !== 'rgba(0, 0, 0, 0)' || social.backgroundImage !== 'none').toBe(true);
        expect(social.width).toBeGreaterThanOrEqual(44);
        expect(social.height).toBeGreaterThanOrEqual(44);
      }
      await expect(menu.locator('.kp-menu-period-pill')).toHaveCount(2);
      const ordered = await page.evaluate(() => {
        const gift = document.querySelector('[data-demo-wedding-gift]');
        const wishes = [...document.querySelectorAll('[data-tx-section=wishes]')].at(-1);
        const closing = document.querySelector('[data-mandatory-closing=true]');
        return Boolean(gift.compareDocumentPosition(wishes) & Node.DOCUMENT_POSITION_FOLLOWING)
          && Boolean(wishes.compareDocumentPosition(closing) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(ordered).toBe(true);
      expect(await noOverflow(page)).toBeLessThanOrEqual(2);
      expect(errors).toEqual([]);
      await page.evaluate(() => document.fonts.ready);
      const programme = page.locator('[data-creative-type=SCHEDULE], [data-tx-section=schedule], [data-section-key=schedule], .kp-program').first();
      if (width === 390) {
        const closingAudit = await new AxeBuilder({ page }).include('[data-mandatory-closing=true]')
          .withRules(['color-contrast']).analyze();
        expect(closingAudit.violations).toEqual([]);
        await gift.locator('img').first().evaluate(async (img) => {
          img.loading = 'eager';
          if (typeof img.decode === 'function') await img.decode().catch(() => {});
        });
        await capture(page, `${code}-mobile-agenda.png`, programme);
        await capture(page, `${code}-mobile-gift.png`, gift);
        await capture(page, `${code}-mobile-wishes.png`, wishes);
        await capture(page, `${code}-mobile-closing.png`, closing);
      }
      await capture(page, `${code}-${width}.png`);
    }
  });
}

test('non-wedding templates preserve category boundaries', async ({ page }) => {
  for (const code of ['housewarming-golden-residence', 'engagement-elegance']) {
    await page.goto(`/templates/${code}/preview?embed=true&open=true`);
    await expect(page.locator('main').first()).toBeVisible();
    await expect(page.locator('[data-demo-wedding-gift]')).toHaveCount(0);
    await expect(page.getByText('ពិធីហែជំនូន', { exact: true })).toHaveCount(0);
  }
});

test('Khmer search, seat, six services, wishes and bilingual handoff', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/templates/khmer-celestial/welcome');
  const name = page.getByRole('searchbox');
  await expect(name).toBeVisible();
  await capture(page, 'welcome-km-390.png');
  await name.fill('Nobody With This Name');
  await name.press('Enter');
  await expect(page.getByText('រកមិនឃើញឈ្មោះរបស់អ្នកទេ។')).toBeVisible();
  await name.fill('សុខ');
  await page.getByRole('button', { name: 'ស្វែងរកឈ្មោះរបស់ខ្ញុំ' }).click();
  await page.getByRole('button', { name: /សុខ វណ្ណា/ }).click();
  await expect(page).toHaveURL(/guest\/demo-guest-sok-vanna/);
  await expect(page.getByText('តុ ០៣').first()).toBeVisible();
  await expect(page.getByText('០៨').first()).toBeVisible();
  await page.getByRole('button', { name: 'ពង្រីកប្លង់' }).click();
  await expect(page.getByText('125%')).toBeVisible();
  await page.getByRole('button', { name: 'កំណត់ប្លង់ដើមវិញ' }).click();
  await capture(page, 'guest-seat-390.png');
  await page.getByRole('tab', { name: 'កម្មវិធីមង្គលការ' }).click();
  await expect(page.getByRole('button', { name: 'ថ្ងៃទី១' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'ថ្ងៃទី២' }).click();
  await expect(page.getByText('ពិធីហែជំនូន', { exact: true })).toBeVisible();
  await capture(page, 'guest-program-390.png');
  await page.getByRole('tab', { name: 'មុខម្ហូប និងភេសជ្ជៈ' }).click();
  await expect(page.locator('#menu .kp-menu-period-pill')).toHaveCount(2);
  await page.getByRole('button', { name: 'ថ្ងៃទី២' }).click();
  await expect(page.getByText('ស៊ុបគ្រឿងសមុទ្រ', { exact: true })).toBeVisible();
  await capture(page, 'guest-menu-390.png');
  await page.getByRole('tab', { name: 'អំណោយ' }).click();
  await expect(page.locator('#welcome-panel-gift')).toBeVisible();
  await page.getByRole('tab', { name: 'ពាក្យជូនពរ' }).click();
  await expect(page.locator('#welcome-panel-wishes form')).toBeVisible();
  await page.getByRole('tab', { name: 'អនុស្សាវរីយ៍' }).click();
  await expect(page.getByRole('heading', { name: 'អនុស្សាវរីយ៍' })).toBeVisible();
  await expect(page.locator('.welcome-memory-tile')).toHaveCount(0);
  await capture(page, 'guest-memories-390.png');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await page.getByRole('tab', { name: 'Your Seat' }).click();
  await expect(page.getByText('Sok Vanna', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Your Seat' }).press('End');
  await expect(page.getByRole('tab', { name: 'Memories' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Wedding Memories' })).toBeVisible();
});

test('guest portal responsive sweep, template themes and full axe checks', async ({ page }) => {
  test.setTimeout(120000);
  const route = '/templates/khmer-celestial/welcome/guest/demo-guest-sok-vanna';
  const measurements = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(route);
    await expect(page.getByText('តុ ០៣').first()).toBeVisible();
    const overflow = await noOverflow(page);
    measurements.push({ width, overflow });
    expect(overflow).toBeLessThanOrEqual(2);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const results = [];
  for (const tab of ['seat', 'program', 'menu', 'gift', 'wishes', 'memories']) {
    await page.goto(`${route}?lang=en&tab=${tab}`);
    await expect(page.locator(`#welcome-panel-${tab}`)).toBeVisible();
    const axe = await new AxeBuilder({ page }).include('.welcome-hub-page')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    results.push({ tab, violations: axe.violations.map(item => ({
      id: item.id, impact: item.impact, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })),
    })) });
  }
  await writeFile(path.join(EVIDENCE, 'responsive-and-axe.json'), JSON.stringify({ measurements, results }, null, 2));
  expect(results.flatMap(result => result.violations)).toEqual([]);
});

async function decodeQr(qr) {
  await expect(qr).toBeVisible();
  const rendered = await qr.evaluate(async frame => {
    const svg = frame.querySelector('svg');
    const matrix = Number(svg.getAttribute('viewBox').split(/\s+/).at(-1));
    const scale = 8;
    const graphic = svg.cloneNode(true);
    graphic.setAttribute('width', matrix * scale);
    graphic.setAttribute('height', matrix * scale);
    const source = new XMLSerializer().serializeToString(graphic);
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = (matrix + 8) * scale;
      canvas.height = (matrix + 8) * scale;
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 4 * scale, 4 * scale);
      return { data: Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data), width: canvas.width, height: canvas.height };
    } finally {
      URL.revokeObjectURL(url);
    }
  });
  return jsQR(new Uint8ClampedArray(rendered.data), rendered.width, rendered.height)?.data;
}

test('demo gift QR uses cropped reference QR with transparent surface and bank details', async ({ page }) => {
  await page.goto('/templates/khmer-celestial/preview?embed=true&open=true');
  const gift = page.locator('[data-demo-wedding-gift]');
  await expect(gift).toBeVisible();
  await expect(gift).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(gift.locator('.kp-demo-gift-code')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(gift.getByText('VIREAK KOEURNG')).toBeVisible();
  await expect(gift.getByText('008 523 247')).toBeVisible();
  await expect(gift.getByText('500 671 467')).toBeVisible();
  const img = gift.locator('.kp-demo-gift-code img');
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  await img.evaluate(async (el) => {
    if (!el.complete) {
      await new Promise((resolve) => {
        el.addEventListener('load', resolve, { once: true });
        el.addEventListener('error', resolve, { once: true });
      });
    }
    if (typeof el.decode === 'function') await el.decode().catch(() => {});
  });
  const dims = await img.evaluate(el => ({ w: el.naturalWidth, h: el.naturalHeight }));
  expect(dims.w).toBeGreaterThan(0);
  expect(dims.w).toBe(dims.h);
});

test('Event Dashboard prints a separate scannable welcome sign', async ({ page, baseURL }) => {
  const welcomeUrl = new URL('/welcome/audit-event?w=welcome-test-fixture', baseURL).href;
  await fixtures(page, 'en');
  await page.route('**/api/v1/invitations/101/welcome-qr', route => route.fulfill({
    json: { data: { invitationId: 101, slug: 'audit-event', welcomeUrl, status: 'ACTIVE',
      seatLookupMode: 'VERIFIED', memoriesEnabled: false, guestUploadsEnabled: false } },
  }));
  await page.route('**/api/v1/public/welcome/audit-event?*', route => route.fulfill({
    json: { data: { slug: 'audit-event', title: 'Wedding programme', groomName: 'Dara', brideName: 'Sokha',
      seatLookupMode: 'DISABLED', memoriesEnabled: false } },
  }));
  await page.goto('/app/events/101/qr?purpose=welcome');
  const sign = page.locator('.qr-entrance-sign');
  const qr = sign.locator('.qr-print-svg-box');
  await expect(sign).toBeVisible({ timeout: 20000 });
  expect(await decodeQr(qr)).toBe(welcomeUrl);
  await capture(page, 'dashboard-qr-sign.png', sign);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.qr-card--welcome')).toBeHidden();
  await expect(sign).toBeVisible();
  await page.pdf({ path: path.join(EVIDENCE, 'dashboard-qr-sign.pdf'), format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  await page.goto(welcomeUrl);
  await expect(page.getByRole('heading', { name: 'Dara & Sokha' })).toBeVisible();
});

test('wishes have no standalone form, place latest wish first, and fade cleanly inside bounded 4-wish viewport', async ({ page }) => {
  const manyWishes = Array.from({ length: 120 }, (_, i) => ({
    id: i + 1,
    guestName: `Guest ${i + 1}`,
    message: `Warm blessing #${i + 1} from family and friends.`,
    respondedAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
  }));

  await page.route('**/api/v1/public/invitations/many-wishes-demo', route => route.fulfill({
    json: {
      data: {
        id: 777,
        slug: 'many-wishes-demo',
        title: 'Dara & Sokha Wedding',
        status: 'PUBLISHED',
        eventType: 'WEDDING',
        templateCode: 'khmer-celestial',
        eventDate: '2027-12-05',
        languageMode: 'EN',
        groomName: 'Dara',
        brideName: 'Sokha',
        enabledSections: JSON.stringify({ wishes: true, rsvp: true, closing: true }),
      },
    },
  }));
  await page.route('**/api/v1/public/invitations/many-wishes-demo/wishes**', route => route.fulfill({
    json: { data: manyWishes },
  }));
  await page.route('**/api/v1/public/invitations/many-wishes-demo/memories**', route => route.fulfill({
    json: { data: { items: [], totalPages: 1 } },
  }));

  await page.goto('/w/many-wishes-demo?lang=en');
  const openBtn = page.getByRole('button', { name: /open|បើក/i }).first();
  if (await openBtn.isVisible().catch(() => false)) await openBtn.click();

  const wishesSection = page.locator('#wishes');
  await expect(wishesSection).toBeVisible({ timeout: 20000 });
  await expect(wishesSection.locator('form')).toHaveCount(0);

  const feed = wishesSection.locator('.kp-wishes-feed');
  await expect(feed).toHaveAttribute('data-total-wishes', '120');
  await expect(feed).toHaveAttribute('data-visible-limit', '4');

  const cards = wishesSection.locator('.kp-v10-wish-card');
  await expect(cards.first()).toContainText('Guest 120');

  const scrollBox = wishesSection.locator('.kp-wishes-scroll');
  await scrollBox.scrollIntoViewIfNeeded();
  const initialBox = await scrollBox.evaluate((el) => ({ clientH: el.clientHeight, scrollH: el.scrollHeight }));
  expect(initialBox.scrollH).toBeGreaterThan(initialBox.clientH);
  expect(initialBox.clientH).toBeLessThanOrEqual(630);

  await expect(cards.first()).toHaveCSS('opacity', '1');
  await scrollBox.evaluate((el) => { el.scrollTop = 360; el.dispatchEvent(new Event('scroll')); });
  await expect.poll(async () => Number(await cards.first().evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.5);
  await scrollBox.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); });
  await expect.poll(async () => Number(await cards.first().evaluate((el) => getComputedStyle(el).opacity))).toBeGreaterThan(0.95);
});

test('Pink Palace real hosted RSVP wishes render only individual cards without outer panel background', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const slug = 'palace-wishes-live';
  const wishes = Array.from({ length: 15 }, (_, i) => ({
    id: i + 1,
    guestName: `Guest ${i + 1}`,
    message: i % 2 === 0 ? `Congratulations! Wishing you a lifetime of joy #${i + 1}.` : `សូមជូនពរឱ្យមានសុភមង្គលជានិច្ច #${i + 1}`,
    respondedAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
  }));

  await page.route(`**/api/v1/public/invitations/${slug}`, route => route.fulfill({
    json: {
      data: {
        id: 888,
        slug,
        title: 'សិរីមង្គលអាពាហ៍ពិពាហ៍',
        status: 'PUBLISHED',
        eventType: 'WEDDING',
        templateCode: 'creative-pink-palace-editorial',
        eventDate: '2027-12-05',
        languageMode: 'KH',
        groomName: 'សុខ ដារ៉ា',
        brideName: 'កែវ ធីតា',
        enabledSections: JSON.stringify({ wishes: true, rsvp: true, closing: true }),
      },
    },
  }));
  await page.route(`**/api/v1/public/invitations/${slug}/wishes**`, route => route.fulfill({
    json: { data: wishes },
  }));
  await page.route(`**/api/v1/public/invitations/${slug}/memories**`, route => route.fulfill({
    json: { data: { items: [], totalPages: 1 } },
  }));

  await page.goto(`/w/${slug}?lang=km`);
  const openBtn = page.getByRole('button', { name: /open|បើក/i }).first();
  await expect(openBtn).toBeVisible({ timeout: 20000 });
  await openBtn.click();

  const wishesWall = page.locator('.pub-wishes-wall');
  await expect(wishesWall).toBeVisible({ timeout: 20000 });
  await wishesWall.scrollIntoViewIfNeeded();

  await expect(page.locator('.pub-rsvp-live')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(wishesWall).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(wishesWall.locator('.pub-wish-card').first()).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(wishesWall.locator('.pub-wish-card').first()).toContainText('Guest 15');

  await capture(page, 'pink-palace-hosted-rsvp-wishes.png', wishesWall);
});
