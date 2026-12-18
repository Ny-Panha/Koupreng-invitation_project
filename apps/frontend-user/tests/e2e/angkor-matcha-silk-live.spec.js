import { mkdir } from "node:fs/promises";
import process from "node:process";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const origin = process.env.MATCHA_TEST_ORIGIN;
const evidence = process.env.MATCHA_EVIDENCE;
const widths = [320, 360, 375, 390, 393, 414, 428, 430, 440, 600, 768, 820, 1024, 1280, 1440, 1920, 2560];
const demo = `${origin}/templates/angkor-matcha-silk/demo`;
const wcag = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

test.skip(!origin, "Set MATCHA_TEST_ORIGIN to a local Koupreng stack migrated through V79");

async function capture(page, file) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: `${evidence}/${test.info().project.name}-${file}.png`, animations: "disabled" });
}

test("opens the curtains, holds them through the muted film, and continues after skip or playback", async ({ page, request }) => {
  const response = await request.get(`${origin}/api/v1/templates/slug/angkor-matcha-silk`);
  expect(response.ok()).toBe(true);
  expect((await response.json()).data).toMatchObject({ code: "angkor-matcha-silk", premium: true, status: "ACTIVE" });
  await page.setViewportSize({ width: 428, height: 926 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(demo);
  const invitation = page.locator("[data-matcha]");
  const cover = invitation.locator(".ams-opening");
  const open = cover.locator(".ci-open");
  await expect(open).toBeVisible({ timeout: 15_000 });
  await expect(cover.locator(".ams-sealed-portrait")).toBeVisible();
  await expect(cover.getByRole("heading")).toContainText(/Chakvik|ចវិ/);
  await expect.poll(() => cover.locator(".ams-seal").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => cover.locator(".ams-name-flourish").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await capture(page, "cover-428");
  const axe = await new AxeBuilder({ page }).include(".ams-opening").withTags(wcag).analyze();
  expect(axe.violations.map(({ id }) => id)).toEqual([]);
  await open.press("Enter");
  await expect(invitation.locator(".ams-curtains")).toBeVisible();
  await expect.poll(() => invitation.locator(".ams-valance").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => invitation.locator(".ams-curtain-left").evaluate(panel => getComputedStyle(panel).transform), { timeout: 3_100 })
    .not.toBe("none");
  await expect.poll(() => invitation.locator(".ams-reveal-wording").evaluate(node => Number(getComputedStyle(node).opacity)), { timeout: 7_000 }).toBeGreaterThan(.85);
  await capture(page, "reveal-428");
  const openingFilm = invitation.locator(".ams-opening[data-film]");
  const video = openingFilm.locator("video");
  await expect(openingFilm).toBeVisible({ timeout: 12_000 });
  await expect(openingFilm.locator(".ams-curtain-left")).toBeVisible();
  await expect(openingFilm.locator(".ams-curtain-right")).toBeVisible();
  await expect(invitation.locator(".ams-reading-content")).toHaveCount(0);
  await expect.poll(() => video.evaluate(player => player.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
  expect(await video.evaluate(player => player.muted && player.playsInline)).toBe(true);
  await capture(page, "opening-film-428");
  await invitation.locator(".ams-open-skip").press("Enter");
  await expect(invitation.locator(".ci-focus")).toBeFocused({ timeout: 12_000 });
  await expect(invitation.locator(".ams-reading-content")).toBeVisible();
  await invitation.locator(".ci-replay").click();
  await expect(open).toBeFocused();
  await open.press("Enter");
  await expect.poll(() => video.evaluate(player => player.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
  await video.evaluate(player => { player.currentTime = Math.max(0, player.duration - .2); });
  await expect(invitation.locator(".ams-reading-content")).toBeVisible();
  await expect(cover).toHaveCount(0);
});

test("renders both languages with reduced motion and fits every requested width", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 428, height: 926 });
  await page.goto(demo);
  const invitation = page.locator("[data-matcha]");
  const cover = invitation.locator(".ams-opening");
  await expect(cover.locator(".ams-sealed-portrait")).toBeVisible();
  const locale = invitation.locator(".ams-locale");
  await expect(locale).toBeVisible();
  if (await invitation.getAttribute("lang") !== "km") await locale.click();
  await expect(invitation).toHaveAttribute("lang", "km");
  for (const width of widths) {
    await page.setViewportSize({ width, height: width >= 768 ? 900 : 926 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `sealed at ${width}px`).toBe(0);
  }
  await page.setViewportSize({ width: 428, height: 926 });
  await capture(page, "khmer-cover-428");
  await cover.locator(".ci-open").press("Enter");
  await expect(invitation.locator(".ams-curtains")).toHaveCount(0);
  await expect(invitation.locator(".ams-countdown-scene h2")).toHaveText("សូមរក្សាទុកកាលបរិច្ឆេទ");
  const formal = invitation.locator("#design-matcha-formal");
  await formal.scrollIntoViewIfNeeded();
  await expect(invitation.locator(".ams-reading-backdrop")).toHaveCount(1);
  await expect(formal).toHaveCSS("background-image", "none");
  await expect(invitation.locator("#design-matcha-program")).toHaveCSS("background-image", "none");
  await expect(invitation.locator("#design-matcha-rsvp")).toHaveCSS("background-image", "none");
  await capture(page, "khmer-formal-428");
  await locale.click();
  await expect(invitation).toHaveAttribute("lang", "en");
  await expect(invitation.locator(".ams-countdown-scene h2")).toHaveText("Save the Date");
  await expect(formal).toContainText("12ND FEBRUARY 2027");
  await expect(invitation.locator(".ams-welcome")).toBeVisible();
  await expect(invitation.locator(".kp-program-day")).toHaveCount(2);
  await expect(invitation.locator(".kp-timeline [data-program-item-id]")).toHaveCount(12);
  await expect(invitation.locator(".kp-timeline .kp-ceremony-art")).toHaveCount(12);
  await invitation.locator("#design-matcha-program").scrollIntoViewIfNeeded();
  await capture(page, "programme-428");
  const countdown = invitation.locator("#design-matcha-countdown .ams-countdown");
  await expect(countdown.locator("dd")).toHaveCount(4);
  expect(await invitation.locator("#design-matcha-gallery").evaluate((gallery) =>
    Boolean(gallery.compareDocumentPosition(document.querySelector("#design-matcha-countdown")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  for (const width of widths) {
    await page.setViewportSize({ width, height: width >= 768 ? 900 : 926 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `open at ${width}px`).toBe(0);
  }
  await page.setViewportSize({ width: 820, height: 1180 });
  await countdown.scrollIntoViewIfNeeded();
  await capture(page, "tablet-820");
  await page.setViewportSize({ width: 1440, height: 900 });
  await formal.scrollIntoViewIfNeeded();
  await capture(page, "desktop-1440");
  const firstPhoto = invitation.locator(".ams-gallery button").first();
  await firstPhoto.click();
  await expect(page.getByRole("dialog", { name: /Photo gallery/ })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("2 / 8")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(firstPhoto).toBeFocused();
});
