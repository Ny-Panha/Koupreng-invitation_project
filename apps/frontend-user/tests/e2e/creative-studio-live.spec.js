import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const user = "http://127.0.0.1:5193";
const admin = "http://127.0.0.1:5194";
const api = "http://127.0.0.1:8188/api/v1";
const studio = "/admin/templates/creative";
const adminCredentials = { identifier: process.env.CREATIVE_ADMIN_EMAIL, password: process.env.CREATIVE_ADMIN_PASSWORD };
const hostCredentials = { identifier: process.env.CREATIVE_HOST_EMAIL, password: process.env.CREATIVE_HOST_PASSWORD };
const artifactPath = process.env.CREATIVE_EVIDENCE;
test.skip(!adminCredentials.password || !hostCredentials.password, "Run against a disposable development stack with local fixture accounts");

async function signedIn(request, credentials) {
  const response = await request.post(`${api}/auth/login`, { data: credentials });
  expect(response.ok()).toBeTruthy();
  return { Authorization: `Bearer ${(await response.json()).accessToken}` };
}

async function data(response, status = 200) {
  expect(response.status(), await response.text()).toBe(status);
  return (await response.json()).data;
}

async function capture(page, name, animations = "disabled") {
  if (!artifactPath) return;
  await mkdir(artifactPath, { recursive: true });
  await page.screenshot({ path: `${artifactPath}/${name}.png`, animations });
}

test("blank Free template reaches the live catalog, Studio and personalized guests and retains its version", async ({ page, browser, playwright }) => {
  const request = await playwright.request.newContext();
  const host = await playwright.request.newContext();
  for (const origin of [user, admin]) {
    const direct = await data(await request.get(`${api}/templates`));
    const throughVite = await data(await request.get(`${origin}/api/v1/templates`));
    expect(throughVite.map(row => row.code)).toEqual(direct.map(row => row.code));
  }
  const adminHeaders = await signedIn(request, adminCredentials);
  const hostHeaders = await signedIn(host, hostCredentials);
  const suffix = randomUUID().slice(0, 8);
  const code = `creative-garden-qa-${suffix}`;
  const title = `Garden Celebration ${suffix}`;

  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.goto(`${admin}/login?next=/templates/new`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto(`${admin}/templates/new`);
  await expect(page.getByRole("heading", { name: "New invitation template" })).toBeVisible();
  await expect(page.locator(".cs-starters img").first()).toHaveJSProperty("complete", true);
  await capture(page, "admin-starter-covers");
  await page.getByLabel("Template name").fill(title);
  await page.getByLabel("Public code").fill(code.replace(/^creative-/, ""));
  await page.getByLabel("Event type").selectOption("BIRTHDAY");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/\d+$/);
  const id = Number(page.url().split("/").at(-1));

  const add = async name => page.getByRole("button", { name, exact: true }).click();
  await add("Cover");
  await add("Heading");
  await page.getByRole("button", { name: "Binding", exact: true }).click();
  await page.getByLabel("Data field").selectOption("guest.name");
  await add("Event details");
  await add("Venue and directions");
  await add("RSVP");
  await add("Image");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Library asset").selectOption("/creative-assets/jasmine.webp");
  await page.getByLabel("Alternative text").fill("Common jasmine");
  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  await expect(canvas.getByText("Honored Guest").first()).toBeVisible();
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  await expect(page.getByRole("button", { name: "Duplicate", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(canvas.getByText("Honored Guest").first()).toBeVisible();
  await expect(canvas.locator('[data-creative-type="CUSTOM_IMAGE"] img')).toHaveAttribute("alt", "Common jasmine");
  expect((await request.get(`${api}/templates/slug/${code}`)).status()).toBe(404);
  await page.getByRole("button", { name: "Validate", exact: true }).click();
  await expect(page.getByText("Ready to publish", { exact: true })).toBeVisible();
  await capture(page, "admin-free-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Canvas", exact: true }).click();
  await expect(canvas.getByText("Honored Guest").first()).toBeVisible();
  expect(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth))).toBe(0);
  await capture(page, "admin-free-mobile");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("button", { name: "Publish to catalog", exact: true }).click();
  await expect(page.getByText("Published", { exact: true })).toBeVisible();

  const first = await data(await request.get(`${api}/templates/slug/${code}`));
  expect(first.premium).toBe(false);
  expect(first.creativeVersionId).toBeGreaterThan(0);
  const catalog = await data(await request.get(`${api}/templates`));
  expect(catalog.some(item => item.code === code)).toBeTruthy();

  const viewer = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  await viewer.addInitScript(() => localStorage.setItem("koupreng.lang", "en"));
  const guestPage = await viewer.newPage();
  await guestPage.goto(`${user}/templates/${code}`);
  await expect(guestPage.getByRole("heading", { name: "An evening in the garden" })).toBeVisible();

  const input = { templateId: id, title, eventType: "BIRTHDAY", eventDate: "2028-11-18", eventTime: "17:00",
    hostName: "Creative Host", venueName: "North Garden", venueAddress: "Phnom Penh", languageMode: "EN", visibility: "PUBLIC" };
  const denied = await host.post(`${api}/invitations`, { headers: hostHeaders, data: { ...input,
    contentJson: JSON.stringify({ creativeOverrides: { accent: "#005500" } }) } });
  expect(denied.status()).toBe(403);
  expect((await denied.json()).code).toBe("CREATIVE_OVERRIDE_FORBIDDEN");
  const privateContract = await host.get(`${api}${studio}/contract`, { headers: hostHeaders });
  expect(privateContract.status()).toBe(403);
  const invitation = await data(await host.post(`${api}/invitations`, { headers: hostHeaders, data: input }), 201);
  expect(invitation.creativeVersionId).toBe(first.creativeVersionId);

  const hostContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await hostContext.addInitScript(() => localStorage.setItem("koupreng.lang", "en"));
  const hostPage = await hostContext.newPage();
  await hostPage.goto(`${user}/login`);
  await hostPage.locator('input[autocomplete="username"]').fill(hostCredentials.identifier);
  await hostPage.locator('input[type=password]').fill(hostCredentials.password);
  await hostPage.locator('button[type=submit]').click();
  await expect(hostPage).not.toHaveURL(/\/login/);
  await hostPage.goto(`${user}/app/events/${invitation.id}/invitation`);
  await expect(hostPage.locator("iframe[title='Live User Template Preview']")).toBeVisible();
  await expect(hostPage.frameLocator("iframe[title='Live User Template Preview']").getByRole("heading", { name: title })).toBeVisible();
  await expect(hostPage.getByText("Simple Mode", { exact: true })).toBeVisible();
  await expect(hostPage.getByRole("region", { name: "Advanced Mode" })).toHaveCount(0);
  await capture(hostPage, "host-free");
  await hostContext.close();

  const guests = [];
  for (const guestName of ["Andrea Test", "Morgan Test"]) {
    const guest = await data(await host.post(`${api}/invitations/${invitation.id}/guests`, { headers: hostHeaders, data: { guestName, seatCount: 1 } }), 201);
    guests.push(guest);
  }
  await data(await host.patch(`${api}/invitations/${invitation.id}/publish`, { headers: hostHeaders }));
  for (const guest of guests) {
    await guestPage.goto(`${user}/i/${invitation.slug}?token=${encodeURIComponent(guest.inviteToken)}`);
    await expect(guestPage.getByRole("heading", { name: guest.guestName })).toBeVisible();
    await expect(guestPage.getByRole("heading", { name: "North Garden" })).toBeVisible();
    await expect(guestPage.getByRole("heading", { name: "An evening in the garden" })).toHaveCount(0);
  }
  const accessibility = await new AxeBuilder({ page: guestPage }).include(".creative-invitation").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(accessibility.violations.map(item => ({ rule: item.id, targets: item.nodes.map(node => node.target) }))).toEqual([]);
  await capture(guestPage, "guest-free-mobile");
  if (artifactPath) {
    const lab = await guestPage.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0];
      return { width: innerWidth, height: innerHeight, domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd),
        loadEventMs: Math.round(navigation.loadEventEnd), resources: performance.getEntriesByType("resource").length };
    });
    await writeFile(`${artifactPath}/guest-navigation-lab.json`, JSON.stringify(lab, null, 2));
  }

  const draft = await data(await request.get(`${api}${studio}/${id}`, { headers: adminHeaders }));
  draft.document.components[0].props.text = "Version two cover";
  const revised = await data(await request.put(`${api}${studio}/${id}`, { headers: adminHeaders, data: {
    name: title, revision: draft.revision, document: draft.document,
  } }));
  const stale = await request.put(`${api}${studio}/${id}`, { headers: adminHeaders, data: {
    name: title, revision: draft.revision, document: draft.document,
  } });
  expect(stale.status()).toBe(409);
  const second = await data(await request.post(`${api}${studio}/${id}/publish`, { headers: adminHeaders, data: { revision: revised.revision } }));
  expect(second.activeVersionId).not.toBe(first.creativeVersionId);
  const existing = await data(await host.get(`${api}/invitations/${invitation.id}`, { headers: hostHeaders }));
  expect(existing.creativeVersionId).toBe(first.creativeVersionId);
  const next = await data(await host.post(`${api}/invitations`, { headers: hostHeaders, data: { ...input, title: `${title} version two` } }), 201);
  expect(next.creativeVersionId).toBe(second.activeVersionId);
  const rollback = await data(await request.post(`${api}${studio}/${id}/versions/${first.creativeVersionId}/restore?activate=true`, {
    headers: adminHeaders, data: { revision: second.revision },
  }));
  expect(rollback.activeVersionId).toBe(first.creativeVersionId);
  await viewer.close();
  await request.dispose();
  await host.dispose();
});

test("Premium starter uses licensed media, checks entitlements and opens with reduced motion", async ({ page, browser, playwright }) => {
  const mysql = process.env.CREATIVE_MYSQL;
  const databaseUser = process.env.CREATIVE_DB_USER;
  test.skip(!mysql || !databaseUser, "Premium acceptance requires the disposable MySQL entitlement fixture");
  const request = await playwright.request.newContext();
  const adminHeaders = await signedIn(request, adminCredentials);
  const host = await playwright.request.newContext();
  const hostResponse = await host.post(`${api}/auth/login`, { data: hostCredentials });
  expect(hostResponse.ok()).toBeTruthy();
  const { accessToken, user: owner } = await hostResponse.json();
  const hostHeaders = { Authorization: `Bearer ${accessToken}` };
  const suffix = randomUUID().slice(0, 8);
  const title = `Botanical Wedding ${suffix}`;

  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.goto(`${admin}/login?next=/templates/new`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/templates\/new/);
  await page.getByRole("button", { name: "Khmer Royal Botanical", exact: true }).click();
  await page.getByLabel("Template name").fill(title);
  await page.getByLabel("Public code").fill(`botanical-qa-${suffix}`);
  await page.getByLabel("Catalog price").fill("12");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/\d+$/);
  const id = Number(page.url().split("/").at(-1));
  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  await expect(canvas.getByRole("heading", { name: "An evening in the garden" })).toBeVisible();
  await page.getByRole("button", { name: "Assets", exact: true }).click();
  await expect(page.locator(".cs-asset-row").filter({ hasText: "Golden birdwing" })).toBeVisible();
  await expect(page.locator(".cs-asset-row").filter({ hasText: "Frangipani" })).toBeVisible();
  await page.getByLabel("Collections").selectOption({ label: "Butterflies" });
  await expect(page.locator(".cs-asset-row")).toHaveCount(2);
  await capture(page, "admin-asset-collections");
  await page.getByLabel("Collections").selectOption("");
  const file = fileURLToPath(new URL("../../public/creative-assets/jasmine.webp", import.meta.url));
  await page.locator('input[type=file]').setInputFiles(file);
  await page.locator(".cs-upload-form").getByLabel("Name", { exact: true }).fill(`Jasmine QA ${suffix}`);
  await page.getByLabel("Source", { exact: true }).fill("Wikimedia Commons");
  await page.getByLabel("Author", { exact: true }).fill("Abithavelu");
  await page.getByLabel("License", { exact: true }).fill("CC0 1.0");
  await page.getByLabel("Commercial use allowed").check();
  await page.getByLabel("Redistribution allowed").check();
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  const asset = page.locator(".cs-asset-row").filter({ hasText: `Jasmine QA ${suffix}` });
  await expect(asset).toBeVisible();
  await asset.getByRole("button", { name: "Insert", exact: true }).click();
  await page.getByRole("button", { name: "Sections", exact: true }).click();
  await page.getByLabel("Preset name").fill(`Jasmine detail ${suffix}`);
  await page.getByRole("button", { name: "Save selected as preset" }).click();
  await expect(page.getByText(`Jasmine detail ${suffix}`, { exact: true })).toBeVisible();
  await page.getByLabel("Device").selectOption("desktop");
  await page.getByRole("button", { name: "Toggle workspace theme" }).click();
  await page.getByRole("navigation", { name: "Creative Studio panels" }).getByRole("button", { name: "Motion", exact: true }).click();
  await expect(page.getByRole("region", { name: "Motion timeline" })).toBeVisible();
  await page.getByRole("button", { name: "Replay motion" }).click();
  await capture(page, "admin-premium-dark");
  await page.getByLabel("Preview language").selectOption("KH");
  await expect(canvas.getByRole("heading", { name: "ពិធីជប់លៀងក្នុងសួន" })).toBeVisible();
  await capture(page, "admin-premium-khmer");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(canvas.locator(".ci-opening-ornament")).toHaveJSProperty("complete", true);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Opening style").selectOption("ceremonial-gate");
  await page.getByLabel("Opening duration (ms)").fill("1400");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(canvas.getByText("សិរីសួរស្តី", { exact: true })).toBeVisible();
  await expect(canvas.getByRole("heading", { name: "ពិធីជប់លៀងក្នុងសួន" })).toBeVisible();
  await capture(page, "admin-premium-khmer-gate");

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("button", { name: "Publish to catalog", exact: true }).click();
  await expect(page.getByText("Published", { exact: true })).toBeVisible();
  const catalog = await data(await request.get(`${api}/templates/${id}`));
  expect(catalog).toMatchObject({ premium: true, price: 12, currency: "USD", checkoutEligible: false });
  const input = { templateId: id, title, eventType: "WEDDING", eventDate: "2028-11-18", eventTime: "17:00",
    groomName: "Dara Test", brideName: "Maly Test", venueName: "Garden Pavilion", venueAddress: "Phnom Penh",
    languageMode: "EN", visibility: "PUBLIC" };
  const denied = await host.post(`${api}/invitations`, { headers: hostHeaders, data: input });
  expect(denied.status()).toBe(403);
  expect((await denied.json()).code).toBe("PACKAGE_FEATURE_REQUIRED");

  expect(Number.isSafeInteger(owner.id)).toBe(true);
  expect(Number.isSafeInteger(id)).toBe(true);
  // This record belongs exclusively to the named, local Playwright fixture database.
  execFileSync(mysql, ["--host=127.0.0.1", "--database=koupreng_creative_acceptance", "--user", databaseUser, "--batch", "--execute",
    `INSERT INTO user_template_access (user_id, template_id, active, access_type) VALUES (${owner.id}, ${id}, TRUE, 'CREATIVE_QA_FIXTURE')`],
  { env: { ...process.env, MYSQL_PWD: process.env.CREATIVE_DB_PASSWORD || "" }, stdio: "pipe" });
  const event = await data(await host.post(`${api}/invitations`, { headers: hostHeaders, data: { ...input,
    contentJson: JSON.stringify({ creativeOverrides: { accent: "#dfc47d" } }) } }), 201);
  const hostContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await hostContext.addInitScript(() => { if (location.origin === "http://127.0.0.1:5193") localStorage.setItem("koupreng.lang", "en"); });
  const hostPage = await hostContext.newPage();
  await hostPage.goto(`${user}/login`);
  await hostPage.locator('input[autocomplete="username"]').fill(hostCredentials.identifier);
  await hostPage.locator('input[type=password]').fill(hostCredentials.password);
  await hostPage.locator('button[type=submit]').click();
  await expect(hostPage).not.toHaveURL(/\/login/);
  await hostPage.goto(`${user}/app/events/${event.id}/invitation`);
  await expect(hostPage.getByRole("button", { name: /Advanced Mode/i })).toBeVisible({ timeout: 12000 });
  await capture(hostPage, "host-premium");
  await hostContext.close();
  const guest = await data(await host.post(`${api}/invitations/${event.id}/guests`, { headers: hostHeaders,
    data: { guestName: "Botanical Guest", seatCount: 1 } }), 201);
  await data(await host.patch(`${api}/invitations/${event.id}/publish`, { headers: hostHeaders }));
  await verifyGuestGate(browser, event, guest, title);
  const approved = await data(await request.get(`${api}${studio}/${id}`, { headers: adminHeaders }));
  expect(approved.activeVersionId).toBe(catalog.creativeVersionId);
  await request.dispose();
  await host.dispose();
});

async function verifyGuestGate(browser, event, guest, title) {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const context = await browser.newContext({ reducedMotion, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${user}/i/${event.slug}?token=${encodeURIComponent(guest.inviteToken)}`);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await expect(page.getByText("សិរីសួរស្តី", { exact: true })).toHaveAttribute("lang", "km");
    await expect(page.getByText("Botanical Guest", { exact: true })).toBeVisible();
    const door = page.locator(".ci-gate-door-left img");
    await expect.poll(() => door.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    const start = page.getByRole("button", { name: "Open invitation" });
    if (reducedMotion === "no-preference") {
      const axe = await new AxeBuilder({ page }).include(".ci-opening")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(axe.violations).toEqual([]);
    }
    await start.focus();
    const coverTop = (await page.locator(".ci-gate").boundingBox()).y;
    if (reducedMotion === "no-preference") await capture(page, "guest-premium-gate");
    await page.keyboard.press("Enter");
    if (reducedMotion === "no-preference") {
      await expect(page.locator(".ci-opening")).toHaveAttribute("data-phase", "sequence");
      expect((await page.locator(".ci-gate").boundingBox()).y).toBeCloseTo(coverTop);
      await expect(page.locator(".ci-gate-door-left")).toHaveCSS("animation-name", "ci-gate-open-left");
      await page.locator(".ci-gate").evaluate(node => {
        for (const motion of node.getAnimations({ subtree: true })) {
          motion.pause();
          motion.currentTime = 950;
        }
      });
      await capture(page, "guest-premium-gate-opening", "allow");
    }
    await expect(page.getByRole("heading", { name: "Garden Pavilion" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Invitation content" })).toBeFocused();
    await page.getByRole("button", { name: "Replay opening" }).click();
    await page.getByRole("button", { name: "Skip opening" }).click();
    await expect(page.locator(".ci-opening")).toHaveCount(0);
    await context.close();
  }
}
