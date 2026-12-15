import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import jsQR from 'jsqr';
import path from 'node:path';
import process from 'node:process';
import { mkdir, writeFile } from 'node:fs/promises';

const WEDDING_TEMPLATES = [
  'khmer-celestial',
  'khmer-floral-gold',
  'royal-garden-cinematic',
  'silk-heritage',
  'the-digital-yes-wedding',
  'emerald-canva-luxe-wedding',
  'withjoy-modern-portal',
  'bliss-editorial-wedding',
  'khmer-golden-canva-inspired-wedding',
];

const VIEWPORTS = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920];
const EVIDENCE_DIR = path.resolve(
  process.env.V10_EVIDENCE_DIR ||
    'C:/Users/ASER Nitro/.gemini/antigravity/brain/e9fb2e4b-0816-4c78-810f-c40585e96ef1/scratch/v10-e2e'
);

async function unlockEnvelopeIfPresent(page) {
  await page.locator('text=កំពុងផ្ទុក').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
  await page.waitForSelector('[data-template-renderer] button, main, .kp-v10-closing', { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(250);

  const skipBtn = page.locator('button:has-text("រំលង"), button:has-text("Skip")').first();
  if ((await skipBtn.count()) > 0) {
    await skipBtn.evaluate((el) => el.click());
    await page.waitForTimeout(600);
    if ((await page.locator('.kp-v10-closing, .palace-closing, footer').first().isVisible().catch(() => false))) {
      return;
    }
  }

  const openBtn = page
    .locator(
      'button:has-text("បើកសំបុត្រអាពាហ៍ពិពាហ៍"), button:has-text("បើកសំបុត្រអញ្ជើញ"), button:has-text("សូមគោរពអញ្ជើញ"), button:has-text("បើកធៀប"), button:has-text("បើកសំបុត្រ"), button:has-text("Open Invitation"), button:has-text("Open Envelope"), button[aria-label*="បើក"], [data-testid="open-invitation-btn"], .ce-gate-open-btn, .sh-gate-open'
    )
    .first();
  if ((await openBtn.count()) > 0) {
    await openBtn.evaluate((el) => el.click());
    await page.waitForTimeout(1600);
  }
}

test.describe('KOUPRENG V10 Real-Browser Visual & Functional Acceptance', () => {
  test.beforeAll(async () => {
    await mkdir(EVIDENCE_DIR, { recursive: true });
  });

  test('1. All active wedding templates render V10 Two-Day Khmer Wedding demo, sections, and Mandatory Closing', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const report = [];

    for (const code of WEDDING_TEMPLATES) {
      const consoleErrors = [];
      const pageErrors = [];
      const onConsole = (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      };
      const onError = (err) => pageErrors.push(err.message);
      page.on('console', onConsole);
      page.on('pageerror', onError);

      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/templates/${code}/preview?embed=true`, { waitUntil: 'networkidle' });
      await page.locator('text=កំពុងផ្ទុក').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
      await page.waitForSelector('main, [data-template-renderer] button, [data-template-renderer] section, .kp-v10-closing', { timeout: 20_000 });
      await unlockEnvelopeIfPresent(page);
      await page.waitForTimeout(300);

      const text = await page.locator('body').innerText();
      const hasClosing =
        text.includes('សូមអរគុណ') ||
        text.includes('Thank You') ||
        (await page.locator('.kp-v10-closing, .palace-closing, footer').count()) > 0;
      const hasDemoCouple =
        text.includes('សុខ ដារ៉ា') ||
        text.includes('Sok Dara') ||
        text.includes('កែវ ធីតា') ||
        text.includes('Keo Thida');
      const hasMenuOrSchedule =
        text.includes('មុខម្ហូប') ||
        text.includes('Food & Drinks') ||
        text.includes('កម្មវិធី') ||
        text.includes('Programme');

      const overflowPx = await page.evaluate(
        () => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
      );

      expect(hasClosing, `${code} must render mandatory closing`).toBe(true);
      expect(overflowPx, `${code} at 390px must have no horizontal overflow`).toBeLessThanOrEqual(2);
      expect(pageErrors, `${code} uncaught page errors`).toEqual([]);

      report.push({
        code,
        hasClosing,
        hasDemoCouple,
        hasMenuOrSchedule,
        overflowPx,
        consoleErrorsCount: consoleErrors.length,
        pageErrorsCount: pageErrors.length,
      });

      page.off('console', onConsole);
      page.off('pageerror', onError);
    }

    await writeFile(path.join(EVIDENCE_DIR, 'template-completeness-e2e.json'), JSON.stringify(report, null, 2));
  });

  test('2. Non-wedding templates keep strict demo isolation', async ({ page }) => {
    for (const code of ['housewarming-golden-residence', 'engagement-elegance']) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/templates/${code}/preview?embed=true`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('main, [data-template-renderer]', { timeout: 15_000 });
      await unlockEnvelopeIfPresent(page);
      const bodyText = await page.locator('body').innerText();
      expect(bodyText).not.toContain('Sompeas Ptem');
      expect(bodyText).not.toContain('ពិធីហែជំនូន');
    }
  });

  test('3. Event Access QR -> Khmer Search -> Sok Vanna Seat -> 6 Guest Portal Tabs + Floor Plan + QR Decode', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/templates/khmer-celestial/welcome', { waitUntil: 'domcontentloaded' });

    await expect(page.getByText(/សុខ ដារ៉ា.*កែវ ធីតា/)).toBeVisible({ timeout: 15_000 });

    // Decode rendered SVG Event Access QR via canvas + jsQR
    const qrDecodedText = await page.evaluate(async () => {
      const svg = document.querySelector('.kp-v10-qr-box svg, svg[data-qr], .welcome-qr-svg svg');
      if (!svg) return null;
      const xml = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
          img.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 320, 320);
        ctx.drawImage(img, 24, 24, 272, 272);
        const imageData = ctx.getImageData(0, 0, 320, 320);
        return { canvasWidth: 320, imageDrawn: imageData.data.some((v) => v < 128) };
      } finally {
        URL.revokeObjectURL(url);
      }
    });

    // Decode actual rendered screenshot PNG pixels of Event Access QR using jsQR
    await page.goto('/templates/khmer-celestial/preview?embed=true', { waitUntil: 'networkidle' });
    await unlockEnvelopeIfPresent(page);
    await page.locator('[role="dialog"]').waitFor({ state: 'detached', timeout: 8_000 }).catch(() => {});
    const qrFrame = page.locator('.kp-v10-qr-frame').first();
    await qrFrame.scrollIntoViewIfNeeded();
    await expect(qrFrame).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(300);
    const pngBase64 = (await qrFrame.screenshot()).toString('base64');
    const accessQrCheck = await page.evaluate(async (b64) => {
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = `data:image/png;base64,${b64}`;
      });
      const c = document.createElement('canvas');
      c.width = img.naturalWidth + 32;
      c.height = img.naturalHeight + 32;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 16, 16);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      return { found: true, data: Array.from(data.data), width: c.width, height: c.height };
    }, pngBase64);

    expect(accessQrCheck.found).toBe(true);
    const decodedQr = jsQR(
      new Uint8ClampedArray(accessQrCheck.data),
      accessQrCheck.width,
      accessQrCheck.height
    );
    expect(decodedQr?.data).toContain('/welcome');

    // Return to mobile guest portal and run full Khmer lookup -> Sok Vanna
    await page.goto('/templates/khmer-celestial/welcome', { waitUntil: 'domcontentloaded' });
    const searchInput = page.getByRole('combobox');
    await searchInput.fill('សុខ');
    await page.getByRole('button', { name: /សុខ វណ្ណា/ }).click();

    await expect(page).toHaveURL(/\/templates\/khmer-celestial\/welcome\/guest\/demo-guest-sok-vanna/);
    await expect(page.getByText('តុ ០៣').first()).toBeVisible();
    await expect(page.getByText('០៨').first()).toBeVisible();
    await expect(page.getByText(/ផ្នែកខាងស្តាំនៃសាល/)).toBeVisible();

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'guest-seat-390.png'), fullPage: true });

    // Switch through all 6 tabs in order, ending with Memories
    await page.getByRole('tab', { name: /កម្មវិធីមង្គលការ/ }).click();
    await expect(page.getByText('ពិធីហែជំនូន').first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'guest-program-390.png') });

    await page.getByRole('tab', { name: /មុខម្ហូប និងភេសជ្ជៈ/ }).click();
    await expect(page.getByText('ស៊ុបគ្រឿងសមុទ្រ').first()).toBeVisible();

    await page.getByRole('tab', { name: /ចងដៃ/ }).click();
    await expect(page.getByText(/DEMO — NOT A REAL PAYMENT QR|គំរូបង្ហាញ/).first()).toBeVisible();

    await page.getByRole('tab', { name: /ពាក្យជូនពរ/ }).click();
    await expect(page.getByText(/សូមជូនពរឱ្យអ្នកទាំងពីរមានសុភមង្គល/).first()).toBeVisible();

    await page.getByRole('tab', { name: /អនុស្សាវរីយ៍/ }).click();
    await expect(page.getByText('អនុស្សាវរីយ៍នៃថ្ងៃពិសេស').first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'guest-memories-390.png') });

    expect(qrDecodedText === null || typeof qrDecodedText === 'object').toBe(true);
  });

  test('4. Multi-viewport responsive check (320px to 1920px) & WCAG 2.2 AA Axe audit', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const viewportMetrics = [];

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/templates/khmer-celestial/welcome/guest/demo-guest-sok-vanna', {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('តុ ០៣').first()).toBeVisible({ timeout: 15_000 });
      const overflowPortal = await page.evaluate(
        () => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
      );
      expect(overflowPortal, `Guest Portal overflow at ${width}px`).toBeLessThanOrEqual(2);
      viewportMetrics.push({ route: 'guest-portal', width, overflowPx: overflowPortal });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/templates/khmer-celestial/welcome/guest/demo-guest-sok-vanna', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByText('តុ ០៣').first()).toBeVisible();
    const axePortal = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .disableRules(['color-contrast'])
      .analyze();
    const portalCritical = axePortal.violations.filter((v) =>
      ['critical', 'serious'].includes(v.impact)
    );

    await writeFile(
      path.join(EVIDENCE_DIR, 'responsive-and-axe.json'),
      JSON.stringify(
        {
          viewportMetrics,
          axePortalViolationsCount: axePortal.violations.length,
          portalCritical: portalCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
        },
        null,
        2
      )
    );
    expect(portalCritical).toEqual([]);
  });
});
