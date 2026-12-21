import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import process from "node:process";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const code = "angkor-olive-royale";
const demo = `/templates/${code}/demo`;
const evidence = process.env.OLIVE_EVIDENCE;
const widths = [320, 360, 375, 390, 393, 414, 428, 430, 768, 1024, 1280, 1440, 1920, 2560];
const root = "[data-olive-royale]";
test.skip(!process.env.OLIVE_QA_ORIGIN, "Requires a local stack with the Angkor Olive Royale Flyway migration");

async function capture(page, testInfo, name, locator = page) {
  if (!evidence || testInfo.project.name !== "chromium") return;
  await mkdir(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready.then(() => null));
  if (locator !== page) {
    await locator.scrollIntoViewIfNeeded();
    await locator.evaluate(node => Promise.allSettled([...node.querySelectorAll("img")].map(image => image.decode())));
  }
  await locator.screenshot({ path: `${evidence}/${name}.jpg`, type: "jpeg", quality: 83 });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("koupreng.lang", "en"));
});

test("uses the live catalog and keeps all chapters available during skip, replay and session return", async ({ page, request }, testInfo) => {
  const response = await request.get(`/api/v1/templates/slug/${code}`);
  expect(response.status()).toBe(200);
  const { data } = await response.json();
  expect(data).toMatchObject({ code, premium: true, price: 0, currency: "USD", checkoutEligible: false });
  if (testInfo.project.name === "chromium") {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Angkor Olive Royale" })).toBeVisible();
    await page.getByRole("button", { name: "Angkor Olive Royale" }).click();
    await expect(page.frameLocator('iframe[src*="angkor-olive-royale"]').locator(root)).toBeVisible();
    await page.goto("/templates");
    await expect(page.getByText("Angkor Olive Royale", { exact: true }).first()).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(demo);
  const intro = page.locator("[data-olive-opening]");
  const film = page.locator("#design-olive-film");
  const hero = page.getByRole("heading", { name: "Dara & Sophea" });
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(intro).toHaveCount(0);
  await page.getByRole("button", { name: "Play intro" }).click();
  await expect(skip).toBeVisible();
  await expect(hero).toBeInViewport();
  await capture(page, testInfo, "01-opening-mobile");
  await skip.press("Enter");
  await expect(intro).toHaveCount(0);
  await expect(hero).toBeFocused();
  await capture(page, testInfo, "02-hero-mobile-en");
  await page.getByRole("button", { name: "Replay intro" }).click();
  await expect(intro).toHaveAttribute("data-olive-opening", "playing");
  await expect(intro).toHaveCount(0, { timeout: 9500 });
  await expect(page.locator("audio")).toHaveCount(0);
  await page.reload();
  await expect(hero).toBeVisible();
  await expect(intro).toHaveCount(0);

  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator(root)).toHaveAttribute("lang", "km");
  await expect(page.getByRole("heading", { name: "តារា & សុភា" })).toBeVisible();
  await capture(page, testInfo, "03-hero-mobile-km");
  await page.getByRole("button", { name: "English" }).click();
  await expect(hero).toBeVisible();
  await expect(film.locator("video")).toHaveCount(0);
  await capture(page, testInfo, "14-film-poster", film);
  await film.getByRole("button", { name: "Load film" }).click();
  await expect(film.locator("video")).toHaveJSProperty("muted", true);
  await expect(film.locator("video")).toHaveAttribute("preload", "none");
  for (const [selector, image] of [
    ["#design-olive-save-date", "04-save-the-date"],
    ["#design-olive-gallery", "05-gallery"],
    ["#design-olive-countdown", "06-countdown"],
    ["#design-olive-details", "07-details"],
    ["#design-olive-venue", "08-map"],
    ["#design-olive-rsvp", "09-rsvp"],
    ["#design-olive-wishes", "10-wishes"],
    [".olive-closing", "11-closing"],
  ]) {
    await expect(page.locator(selector)).toBeVisible();
    await capture(page, testInfo, image, page.locator(selector));
  }
  await expect(page.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", /google\.com\/maps/);
  const thumbnail = page.locator(".olive-gallery button").first();
  await thumbnail.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(thumbnail).toBeFocused();
  await page.getByRole("textbox", { name: "Guest name" }).fill("Synthetic Guest");
  await page.getByRole("button", { name: /submit rsvp/i }).click();
  await expect(page.locator("#design-olive-rsvp").getByRole("status")).toContainText(/demo/i);
});

test("supports direct anchors, all target widths, reduced motion and keyboard access", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${demo}#design-olive-venue`);
  await expect(page.locator("#design-olive-venue")).toBeInViewport({ timeout: 15000 });
  await expect(page.locator("[data-olive-opening]")).toHaveCount(0);
  await expect(page.locator(".olive-intro-tools")).toHaveCount(0);
  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator(root)).toHaveAttribute("lang", "km");
  for (const width of widths) {
    await page.setViewportSize({ width, height: width <= 430 ? 710 : 900 });
    const dimensions = await page.locator(root).evaluate(element => [element.scrollWidth, element.clientWidth]);
    expect(dimensions[0], `Overflow at ${width}px`).toBeLessThanOrEqual(dimensions[1]);
    await expect(page.getByRole("button", { name: "English" })).toHaveCSS("min-height", "44px");
  }
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await capture(page, testInfo, "12-khmer-tablet");
  await expect(page.locator(".olive-greeting")).toHaveText("សិរីសួស្តី");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "English" }).click();
  await capture(page, testInfo, "13-english-desktop");
  const axe = await new AxeBuilder({ page }).include(root)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map(violation => ({ id: violation.id, targets: violation.nodes.map(node => node.target) }))).toEqual([]);
});

test("completes the opening when graphics and curtain assets fail", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return String(type).includes("webgl") ? null : original.call(this, type, ...args);
    };
  });
  await page.route("**/olive-silk.webp", route => route.abort());
  await page.goto(demo);
  await page.getByRole("button", { name: "Play intro" }).click();
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeVisible();
  await expect(page.locator("[data-olive-opening]")).toHaveCount(0, { timeout: 9500 });
  await expect(page.getByRole("heading", { name: "Dara & Sophea" })).toBeVisible();
});

test("uses the existing entitlement, Studio, publishing and moderated wishes paths", async ({ page, browser, request }, testInfo) => {
  const adminOrigin = process.env.OLIVE_QA_ADMIN;
  const mysql = process.env.OLIVE_QA_MYSQL;
  const schema = process.env.OLIVE_QA_SCHEMA;
  const admin = { identifier: process.env.OLIVE_QA_ADMIN_EMAIL, password: process.env.OLIVE_QA_ADMIN_PASSWORD };
  const host = { identifier: process.env.OLIVE_QA_HOST_EMAIL, password: process.env.OLIVE_QA_HOST_PASSWORD };
  test.skip(testInfo.project.name !== "chromium" || !adminOrigin || !mysql || !admin.password || !host.password,
    "The isolated MySQL and synthetic accounts are required for the full publishing journey");
  expect(schema).toMatch(/^koupreng_olive_[a-z0-9_]+_qa$/);
  const api = `${process.env.OLIVE_QA_API}/api/v1`;
  const data = async (response, status = 200) => {
    expect(response.status(), await response.text()).toBe(status);
    return (await response.json()).data;
  };
  const signedIn = async credentials => {
    const response = await request.post(`${api}/auth/login`, { data: credentials });
    expect(response.status()).toBe(200);
    const { accessToken, user } = await response.json();
    return { user, headers: { Authorization: `Bearer ${accessToken}` } };
  };
  const fixtureSql = sql => execFileSync(mysql, ["--host=127.0.0.1", `--database=${schema}`,
    "--user", process.env.OLIVE_QA_DB_USER, "--batch", "--execute", sql],
  { env: { ...process.env, MYSQL_PWD: process.env.OLIVE_QA_DB_PASSWORD }, stdio: "pipe" });

  const { id: templateId, creativeVersionId } = await data(await request.get(`${api}/templates/slug/${code}`));
  const { user: owner, headers: hostHeaders } = await signedIn(host);
  const { headers: adminHeaders } = await signedIn(admin);
  expect(Number.isSafeInteger(owner.id) && Number.isSafeInteger(templateId)).toBe(true);
  const draft = await data(await request.get(`${api}/admin/templates/creative/${templateId}`, { headers: adminHeaders }));
  expect(draft.activeVersionId).toBe(creativeVersionId);
  const suffix = randomUUID().slice(0, 8);
  const copyCode = `olive-qa-${suffix}`;
  const duplicate = await data(await request.post(`${api}/admin/templates/creative/${templateId}/duplicate`, {
    headers: adminHeaders, data: { name: "Olive test edition", code: copyCode },
  }), 201);
  const duplicateUrl = `${api}/admin/templates/creative/${duplicate.template.id}`;
  const updated = structuredClone(duplicate.document);
  updated.opening.duration = 6000;
  const revision = await data(await request.put(duplicateUrl, {
    headers: adminHeaders, data: { name: "Olive test edition", revision: duplicate.revision, document: updated },
  }));
  await data(await request.post(`${duplicateUrl}/publish`, { headers: adminHeaders, data: { revision: revision.revision } }));

  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto(`${adminOrigin}/login?next=/templates/${templateId}`);
  await page.locator("#identifier").fill(admin.identifier);
  await page.locator("#password").fill(admin.password);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto(`${adminOrigin}/templates/${templateId}`);
  await expect(page.frameLocator('iframe[title="Live invitation preview"]').locator(root)).toBeVisible();
  await capture(page, testInfo, "15-admin-creative-studio");

  const input = { templateId, title: "Olive QA wedding", eventType: "WEDDING", eventDate: "2028-11-19", eventTime: "17:30",
    groomName: "Dara Test", brideName: "Sophea Test", venueName: "Olive test venue", venueAddress: "Phnom Penh",
    languageMode: "EN", visibility: "PUBLIC" };
  const fixtureFilter = `user_id=${owner.id} AND template_id=${templateId} AND access_type='OLIVE_QA_FIXTURE'`;
  fixtureSql("UPDATE packages SET max_invitations = GREATEST(COALESCE(max_invitations, 20), 20) WHERE code = 'FREE'");
  fixtureSql(`DELETE FROM user_template_access WHERE ${fixtureFilter}`);
  const denied = await request.post(`${api}/invitations`, { headers: hostHeaders, data: input });
  expect(denied.status()).toBe(403);
  expect((await denied.json()).code).toBe("PACKAGE_FEATURE_REQUIRED");
  fixtureSql(`INSERT INTO user_template_access (user_id, template_id, active, access_type) VALUES (${owner.id}, ${templateId}, TRUE, 'OLIVE_QA_FIXTURE')`);
  try {
    const event = await data(await request.post(`${api}/invitations`, { headers: hostHeaders, data: { ...input,
      contentJson: JSON.stringify({ messageText: "A formal wedding invitation for our family and friends.",
        eventTimezone: "Asia/Phnom_Penh" }),
    } }), 201);
    expect(event.creativeVersionId).toBe(creativeVersionId);

    const hostPage = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: "reduce" });
    await hostPage.addInitScript(() => localStorage.setItem("koupreng.lang", "en"));
    await hostPage.goto(`${process.env.OLIVE_QA_ORIGIN}/login`);
    await hostPage.locator('input[autocomplete="username"]').fill(host.identifier);
    await hostPage.locator('input[type="password"]').fill(host.password);
    await hostPage.locator('button[type="submit"]').click();
    await expect(hostPage).not.toHaveURL(/\/login/);
    await hostPage.goto(`${process.env.OLIVE_QA_ORIGIN}/templates/browse?q=Angkor%20Olive%20Royale`);
    await expect(hostPage.getByText("Angkor Olive Royale", { exact: true }).first()).toBeVisible();
    await hostPage.goto(`${process.env.OLIVE_QA_ORIGIN}/app/events/new?template=${code}`);
    await expect(hostPage.getByText("Angkor Olive Royale", { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await hostPage.goto(`${process.env.OLIVE_QA_ORIGIN}/app/events/${event.id}/invitation`);
    await expect(hostPage.getByRole("button", { name: /Advanced Mode/i })).toBeVisible();
    await capture(hostPage, testInfo, "16-owner-invitation-studio");
    await hostPage.close();

    const guest = await data(await request.post(`${api}/invitations/${event.id}/guests`, {
      headers: hostHeaders, data: { guestName: "Olive Test Guest", seatCount: 1 },
    }), 201);
    await data(await request.patch(`${api}/invitations/${event.id}/publish`, { headers: hostHeaders }));
    const guestPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await guestPage.goto(`${process.env.OLIVE_QA_ORIGIN}/i/${event.slug}`);
    await expect(guestPage.locator(".olive-ticket")).toHaveCount(0);
    await guestPage.goto(`${process.env.OLIVE_QA_ORIGIN}/i/${event.slug}?token=${encodeURIComponent(guest.inviteToken)}`);
    await expect(guestPage.getByRole("heading", { name: "Dara Test & Sophea Test" })).toBeVisible();
    await expect(guestPage.locator(".olive-guest")).toHaveText("Olive Test Guest");
    await expect(guestPage.locator(".olive-hero .olive-monogram")).toHaveText("D · S");
    await expect(guestPage.locator("#design-olive-story")).toHaveCount(0);
    await expect(guestPage.locator("#design-olive-film")).toHaveCount(0);
    await expect(guestPage.locator(".olive-ticket")).toBeAttached();
    const form = guestPage.locator("#design-olive-rsvp");
    await form.getByRole("textbox", { name: "Message" }).fill("Warm wishes from a synthetic guest.");
    await form.getByRole("checkbox", { name: /allow hosts to display my wish/i }).check();
    await form.getByRole("button", { name: "Submit RSVP" }).click();
    await expect(form.getByRole("heading", { name: "RSVP received" })).toBeVisible();
    await guestPage.getByRole("button", { name: "My ticket" }).click();
    const ticket = guestPage.getByRole("dialog", { name: "Digital Invitation Ticket" });
    await expect(ticket.getByTestId("ticket-modal-guest-name")).toHaveText("Olive Test Guest");
    await expect(ticket.locator("[data-ticket-state]")).toHaveAttribute("data-ticket-state", "ready");
    await ticket.getByRole("button", { name: "Close digital ticket" }).click();
    const wishes = await data(await request.get(`${api}/invitations/${event.id}/wishes`, { headers: hostHeaders }));
    const wish = wishes.find(item => item.message === "Warm wishes from a synthetic guest.");
    expect(wish).toBeTruthy();
    expect(wish.wishApproved).toBe(false);
    await expect(guestPage.locator("#wishes")).not.toContainText("Warm wishes from a synthetic guest.");
    await data(await request.post(`${api}/invitations/${event.id}/wishes/${wish.rsvpId}/approve`, { headers: hostHeaders }));
    await guestPage.reload();
    await expect(guestPage.locator("#wishes")).toContainText("Warm wishes from a synthetic guest.");
    await capture(guestPage, testInfo, "17-published-guest");
    await guestPage.close();
  } finally {
    fixtureSql(`DELETE FROM user_template_access WHERE ${fixtureFilter}`);
  }
});
