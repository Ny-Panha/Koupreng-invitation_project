import { expect, test } from "@playwright/test";
import { fixtures } from "./support/studioFixtures.js";
import { installOverhaulFixtures } from "./support/overhaulFixtures.js";

test("studio allocates useful controls and preview space at nine viewport widths", async ({page}) => {
  test.setTimeout(120000);
  await fixtures(page,"en");
  const errors=[]; page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error") errors.push(message.text());});
  for(const width of [320,375,390,430,768,1024,1366,1440,1920]) {
    await page.setViewportSize({width,height:900});
    await page.goto("/app/events/101/invitation");
    await expect(page.locator(".studio-toolbar")).toHaveCount(1);
    await expect(page.getByRole('textbox', { name: 'Main Title', exact: true })).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    if(width>=1024) {
      const controls=await page.locator(".pe-editor-column").boundingBox();
      const preview=await page.locator(".pe-preview-column").boundingBox();
      expect(controls.width).toBeGreaterThanOrEqual(340);
      const split = Number(await page.getByRole('separator', { name: 'Editor and preview size' }).getAttribute('aria-valuenow'));
      expect(split).toBe(60);
      expect(100 * controls.width / (controls.width + preview.width)).toBeCloseTo(split, 0);
      expect(preview.width).toBeGreaterThanOrEqual(280);
      expect(Math.abs(controls.y-preview.y)).toBeLessThan(2);
      if (width === 1440) {
        await page.getByRole('button', { name: 'Preview invitation', exact: true }).click();
        await expect(page.locator('.studio-preview-sheet iframe')).toBeAttached();
        await expect(page.locator('iframe')).toHaveCount(1);
        await page.getByRole('button', { name: 'Return to editing', exact: true }).click();
        await expect(page.locator('.invitation-studio iframe')).toBeAttached();
      }
    } else {
      await expect(page.locator('iframe')).toHaveCount(0);
      await page.getByRole('button', { name: 'Preview invitation', exact: true }).click();
      await expect(page.locator(".pe-preview-column")).toBeVisible();
      await expect(page.locator(".pe-editor-column")).toBeAttached();
      expect(await page.locator('.pe-editor-column').evaluate(e => Boolean(e.closest('[inert]')))).toBe(true);
      await expect(page.locator('iframe')).toHaveCount(1);
      await page.getByRole('button', {name:'Return to editing', exact:true}).click();
      await expect(page.locator('.pe-editor-column')).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test("featured event uses a compact horizontal card and actual type filters",async({page})=>{
  await installOverhaulFixtures(page,"en");
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/app/events");
  const cards = page.locator('.event-card');
  const wedding = cards.getByRole('heading', { name: 'Dara & Sophea' });
  const birthday = cards.getByRole('heading', { name: 'Sokha’s birthday' });
  await expect(wedding).toBeVisible();
  await expect(birthday).toBeVisible();
  await page.getByText('Filters & sort', { exact: true }).click();
  const filter = page.getByLabel('Event type', { exact: true });
  await filter.selectOption('WEDDING');
  const card=page.locator(".event-card--featured");
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { name: 'Dara & Sophea' })).toBeVisible();
  await expect(birthday).toHaveCount(0);
  const image=await card.locator(".event-card-img-wrap").boundingBox();
  const body=await card.locator(".event-card-body").boundingBox();
  expect(body.x).toBeGreaterThan(image.x+image.width-2);
  expect((await card.boundingBox()).height).toBeLessThan(480);
  await filter.selectOption('BIRTHDAY');
  await expect(card.getByRole('heading', { name: 'Sokha’s birthday' })).toBeVisible();
  await expect(wedding).toHaveCount(0);
});

test('a delayed preview receives the latest draft and ignores a sibling message', async ({ page }) => {
  await fixtures(page, 'en');
  await page.setViewportSize({ width: 1280, height: 800 });
  let resume;
  const delay = new Promise(resolve => { resume = resolve; });
  await page.route('**/templates/khmer-celestial/preview?*', async route => {
    await delay;
    await route.continue();
  });
  try {
    await page.goto('/app/events/101/invitation', { waitUntil: 'domcontentloaded' });
    const frame = page.locator('.invitation-studio iframe');
    await expect(frame).toHaveCount(1);
    const title = page.getByRole('textbox', { name: 'Main Title', exact: true });
    await title.fill('Previous fixture title');
    await title.fill('Current fixture title');
    await frame.evaluate(iframe => {
      const sessionId = new URL(iframe.src).searchParams.get('previewSession');
      window.postMessage({ type: 'PREVIEW_READY', sessionId }, location.origin);
    });
    await expect(page.locator('.studio-preview-recovery')).toBeVisible();
    resume();
    const canvas = frame.contentFrame();
    await expect(canvas.locator('.kc-root')).toBeVisible();
    await expect(page.locator('.studio-preview-recovery')).toHaveCount(0);
    await page.getByRole('tab', { name: 'Full invitation' }).click();
    await expect(canvas.getByText('Current fixture title', { exact: true }).first()).toBeVisible();
    await expect(canvas.getByText('Previous fixture title', { exact: true })).toHaveCount(0);
    await expect(page.locator('.invitation-studio iframe')).toHaveCount(1);
  } finally {
    resume();
  }
});

test('offline preview retries in place after reconnecting', async ({ page, context }) => {
  await fixtures(page, 'en');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/events/101/invitation');
  const trigger = page.getByRole('button', { name: 'Preview invitation', exact: true });
  await expect(trigger).toBeVisible();
  await context.setOffline(true);
  try {
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Invitation preview' });
    const retry = dialog.getByRole('button', { name: 'Reload preview' });
    await expect(retry).toBeVisible({ timeout: 16_000 });
    await expect(dialog.getByRole('status')).toContainText('Your draft is still in the editor.');
    await context.setOffline(false);
    await retry.click();
    await expect(dialog.locator('iframe')).toHaveCount(1);
    await expect(dialog.frameLocator('iframe').locator('.kc-root')).toBeVisible();
    await expect(dialog.locator('.studio-preview-recovery')).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
});

test.describe('Studio preview and notices on touch screens', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' });

  test('the deferred preview restores the current editor position on repeated Escape', async ({ page }) => {
    await fixtures(page, 'en');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app/events/101/invitation');
    const title = page.getByRole('textbox', { name: 'Main Title', exact: true });
    const trigger = page.getByRole('button', { name: 'Preview invitation', exact: true });
    const preview = page.getByRole('dialog', { name: 'Invitation preview' });
    await title.focus();

    for (const offset of [120, 340]) {
      await title.blur();
      await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), offset);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(offset);
      await trigger.click();
      const frame = preview.frameLocator('iframe');
      await expect(frame.locator('#root')).toBeAttached();
      await expect(frame.locator('script[src*="telegram-web-app.js"]')).toHaveCount(0);
      await frame.locator('body').press('Escape');
      await expect(preview).toHaveCount(0);
      await expect(title).toBeFocused();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(offset);
    }
  });

  test('Khmer offline actions clear the Studio dock with measurable touch targets', async ({ page }) => {
    await fixtures(page, 'km');
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/app/events/101/invitation');
    await expect(page.locator('.studio-toolbar-actions')).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    const offline = page.locator('.kp-pwa-pill--offline');
    await expect(offline).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => offline.evaluate(pill => {
      const dock = document.querySelector('.studio-toolbar-actions').getBoundingClientRect();
      const retry = pill.querySelector('button').getBoundingClientRect();
      return {
        clearsDock: pill.getBoundingClientRect().bottom <= dock.top - 7,
        touchTarget: retry.width >= 44 && retry.height >= 44,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    })).toEqual({ clearsDock: true, touchTarget: true, overflow: false });
  });
});
