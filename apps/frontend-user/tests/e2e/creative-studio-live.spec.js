import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const user = process.env.CREATIVE_USER_ORIGIN || "http://127.0.0.1:5193";
const admin = process.env.CREATIVE_ADMIN_ORIGIN || "http://127.0.0.1:5194";
const api = `${process.env.CREATIVE_API_ORIGIN || "http://127.0.0.1:8188"}/api/v1`;
const studio = "/admin/templates/creative";
const adminCredentials = { identifier: process.env.CREATIVE_ADMIN_EMAIL, password: process.env.CREATIVE_ADMIN_PASSWORD };
const hostCredentials = { identifier: process.env.CREATIVE_HOST_EMAIL, password: process.env.CREATIVE_HOST_PASSWORD };
const artifactPath = process.env.CREATIVE_EVIDENCE;
const fixtureDatabase = process.env.CREATIVE_DB_NAME || "koupreng_creative_acceptance";
const viewports = [[360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];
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

function grantFixtureAccess(owner, templateId) {
  expect(fixtureDatabase).toMatch(/^koupreng_[a-z0-9_]+_(?:acceptance|qa)$/);
  expect(Number.isSafeInteger(owner.id)).toBe(true);
  expect(Number.isSafeInteger(templateId)).toBe(true);
  execFileSync(process.env.CREATIVE_MYSQL, ["--host=127.0.0.1", `--database=${fixtureDatabase}`, "--user", process.env.CREATIVE_DB_USER,
    "--batch", "--execute",
    `INSERT INTO user_template_access (user_id, template_id, active, access_type) VALUES (${owner.id}, ${templateId}, TRUE, 'CREATIVE_QA_FIXTURE')`],
  { env: { ...process.env, MYSQL_PWD: process.env.CREATIVE_DB_PASSWORD || "" }, stdio: "pipe" });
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

  await page.addInitScript(() => {
    if (!localStorage.getItem("koupreng.admin.lang")) localStorage.setItem("koupreng.admin.lang", "en");
  });
  await page.goto(`${admin}/login?next=/templates/new`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto(`${admin}/templates/new`);
  await expect(page.getByRole("heading", { name: "New invitation template" })).toBeVisible();
  await expect(page.locator(".cs-starters img").first()).toHaveJSProperty("complete", true);
  await capture(page, "admin-starter-covers");
  await page.evaluate(() => localStorage.setItem("koupreng.admin.lang", "km"));
  await page.reload();
  await expect(page.getByRole("heading", { name: "គំរូសំបុត្រថ្មី" })).toBeVisible();
  await capture(page, "admin-creation-khmer");
  await page.evaluate(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.reload();
  const measurements = [];
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    measurements.push({ surface: "creation", width, height, overflow });
    expect(overflow, `creation ${width} × ${height}`).toBe(0);
    if (width === 390) await capture(page, "admin-creation-mobile");
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  const creationAxe = await new AxeBuilder({ page }).include(".creative-creation")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(creationAxe.violations).toEqual([]);
  const search = page.getByRole("searchbox", { name: "Search starters" });
  await search.fill("silk");
  await expect(page.getByRole("button", { name: /Silk & Ink Editorial/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Blank canvas/ })).toHaveCount(0);
  await search.fill("");
  await page.getByLabel("Art direction").selectOption("FLORAL");
  await expect(page.locator(".cs-starters button")).toHaveCount(2);
  await page.getByLabel("Art direction").selectOption("");
  await page.getByRole("button", { name: "Continue", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Name your template" })).toBeFocused();
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/new$/);
  await page.getByLabel("Template name").fill(title);
  await page.getByLabel("Public code").fill("Invalid CODE!");
  await page.getByRole("button", { name: "Create draft" }).click();
  expect(await page.getByLabel("Public code").evaluate(field => field.validity.patternMismatch)).toBe(true);
  await page.getByLabel("Public code").fill(code.replace(/^creative-/, ""));
  await page.getByLabel("Event type").selectOption("BIRTHDAY");
  await page.getByRole("button", { name: "Back to starters", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByLabel("Template name")).toHaveValue(title);
  await expect(page.getByLabel("Event type")).toHaveValue("BIRTHDAY");
  await expect(page.getByText(`/templates/${code}`, { exact: true })).toBeVisible();
  await capture(page, "admin-creation-identity");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/\d+$/);
  const id = Number(page.url().split("/").at(-1));

  const add = async name => page.getByRole("button", { name, exact: true }).click();
  await add("Cover");
  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  const drag = page.getByRole("button", { name: "Drag Spacer", exact: true });
  await drag.scrollIntoViewIfNeeded();
  const start = await drag.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2, { steps: 3 });
  const drop = page.locator(".cs-canvas-drop");
  await expect(drop).toBeVisible();
  const target = await drop.boundingBox();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(canvas.locator('[data-creative-type="SPACER"]')).toHaveCount(1);
  await add("Heading");
  await page.getByRole("button", { name: "Binding", exact: true }).click();
  await page.getByLabel("Data field").selectOption("guest.name");
  await page.getByRole("button", { name: "Layout", exact: true }).click();
  await page.getByLabel("Apply to").selectOption("mobile");
  await page.getByLabel("Width (%)").fill("82");
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.getByLabel("Font size", { exact: true }).fill("28");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByLabel("Font size", { exact: true })).toHaveValue("");
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(page.getByLabel("Font size", { exact: true })).toHaveValue("28");
  await page.getByRole("button", { name: "Motion", exact: true }).last().click();
  await page.getByRole("combobox", { name: "Preset", exact: true }).selectOption("rise");
  await add("Event details");
  await add("Venue and directions");
  await add("RSVP");
  await add("Image");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Library asset").selectOption("/creative-assets/jasmine.webp");
  await page.getByLabel("Alternative text").fill("Common jasmine");
  await expect(canvas.getByText("Honored Guest").first()).toBeVisible();
  await canvas.getByRole("button", { name: "Select Heading", exact: true }).press("Enter");
  await expect(canvas.locator('[data-creative-type="HEADING"]')).toHaveAttribute("data-selected", "true");
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  await page.locator(".cs-layer-select").filter({ hasText: /^Image$/ }).click();
  await expect(page.getByRole("button", { name: "Duplicate", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Move up", exact: true }).press("Enter");
  await expect(canvas.locator('[data-creative-type="CUSTOM_IMAGE"] ~ [data-creative-type="RSVP"]')).toHaveCount(1);
  await page.getByRole("button", { name: "Move down", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Zoom to selection", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Zoom", exact: true })).not.toHaveValue("fit");
  await page.getByRole("button", { name: "Fit canvas", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Zoom", exact: true })).toHaveValue("fit");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(canvas.getByText("Honored Guest").first()).toBeVisible();
  await expect(canvas.locator('[data-creative-type="CUSTOM_IMAGE"] img')).toHaveAttribute("alt", "Common jasmine");
  expect((await request.get(`${api}/templates/slug/${code}`)).status()).toBe(404);
  await page.getByRole("button", { name: "Validate", exact: true }).click();
  await expect(page.getByText("Ready to publish", { exact: true })).toBeVisible();
  await capture(page, "admin-free-desktop");
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    if (width < 821) await page.getByRole("button", { name: "Canvas", exact: true }).click();
    await expect(canvas.getByText("Honored Guest").first()).toBeVisible();
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    measurements.push({ surface: "editor", width, height, overflow });
    expect(overflow, `editor ${width} × ${height}`).toBe(0);
    if (width === 390) await capture(page, "admin-free-mobile");
    if (width === 768) await capture(page, "admin-free-tablet");
  }
  if (artifactPath) await writeFile(`${artifactPath}/studio-viewports.json`, JSON.stringify(measurements, null, 2));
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
  await page.getByRole("button", { name: /Khmer Royal Botanical/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Template name").fill(title);
  await page.getByLabel("Public code").fill(`botanical-qa-${suffix}`);
  await page.getByLabel("Catalog price").fill("12");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/\d+$/);
  const id = Number(page.url().split("/").at(-1));
  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  await expect(canvas.getByRole("heading", { name: "An evening in the garden" })).toBeVisible();
  await page.getByRole("button", { name: "Assets", exact: true }).click();
  await page.getByLabel("Collections").selectOption({ label: "Botanical study" });
  await expect(page.locator(".cs-asset-row")).toHaveCount(4);
  const flower = page.locator(".cs-asset-row").filter({ hasText: "Coral frangipani branch" });
  await flower.getByRole("button", { name: "Favorite asset" }).click();
  await page.getByLabel("Favorites only").check();
  await expect(page.locator(".cs-asset-row")).toHaveCount(1);
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator(".cs-asset-results")).toHaveAttribute("data-view", "list");
  await flower.getByRole("button", { name: "Preview Coral frangipani branch" }).click();
  const assetPreview = page.getByRole("dialog", { name: "Coral frangipani branch" });
  await expect(assetPreview.getByText("Commercial use and redistribution allowed")).toBeVisible();
  await expect.poll(() => assetPreview.locator("img").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await capture(page, "admin-asset-preview");
  await page.keyboard.press("Escape");
  await expect(assetPreview).toHaveCount(0);
  await expect(flower.getByRole("button", { name: "Preview Coral frangipani branch" })).toBeFocused();
  await flower.getByRole("button", { name: "Preview Coral frangipani branch" }).click();
  await assetPreview.getByRole("button", { name: "Insert", exact: true }).click();
  await expect(canvas.locator('img[src="/creative-assets/frangipani-coral.webp"]')).toHaveCount(1);
  await page.getByLabel("Favorites only").uncheck();
  await page.getByRole("button", { name: "Grid view" }).click();
  await page.getByLabel("Collections").selectOption("");
  await expect(page.locator(".cs-asset-row").filter({ hasText: "Golden birdwing" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Design library" }).getByText("Frangipani blossoms", { exact: true })).toBeVisible();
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
  const upload = page.getByRole("button", { name: "Upload", exact: true });
  const uploadRoute = "**/api/v1/admin/templates/creative/assets";
  const uploadFailure = Promise.withResolvers();
  await page.route(uploadRoute, async route => {
    if (route.request().method() !== "POST") return route.continue();
    await uploadFailure.promise;
    await route.fulfill({ status: 503, json: { message: "Synthetic upload interruption" } });
  });
  await upload.click();
  try {
    await expect(page.getByRole("progressbar", { name: "Upload progress" })).toBeVisible();
    await expect(upload).toBeDisabled();
  } finally { uploadFailure.resolve(); }
  await expect(page.getByRole("alert").filter({ hasText: "Synthetic upload interruption" })).toBeVisible();
  await expect(page.getByLabel("License", { exact: true })).toHaveValue("CC0 1.0");
  await page.unroute(uploadRoute);
  const uploadStart = Date.now();
  await upload.click();
  const asset = page.locator(".cs-asset-row").filter({ hasText: `Jasmine QA ${suffix}` });
  await expect(asset).toBeVisible();
  if (artifactPath) await writeFile(`${artifactPath}/asset-upload-lab.json`, JSON.stringify({
    uploadAndRefreshMs: Date.now() - uploadStart, repetitions: 1, medium: "local WebP",
  }, null, 2));
  await asset.getByRole("button", { name: "Favorite asset" }).click();
  await expect(asset.getByRole("button", { name: "Favorite asset" })).toHaveAttribute("aria-pressed", "true");
  await asset.getByRole("button", { name: "Insert", exact: true }).click();
  await page.getByRole("button", { name: "Sections", exact: true }).click();
  await page.getByLabel("Preset name").fill(`Jasmine detail ${suffix}`);
  await page.getByRole("button", { name: "Save selected as preset" }).click();
  await expect(page.getByText(`Jasmine detail ${suffix}`, { exact: true })).toBeVisible();
  const preset = page.locator(".cs-preset").filter({ has: page.getByText(`Jasmine detail ${suffix}`, { exact: true }) });
  await preset.getByRole("button", { name: "Duplicate preset" }).click();
  const copy = page.locator(".cs-preset").filter({ has: page.getByText(`Jasmine detail ${suffix} copy`, { exact: true }) });
  await expect(copy).toBeVisible();
  await copy.getByRole("button", { name: "Archive preset" }).click();
  await expect(copy).toHaveCount(0);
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
  const uploaded = (await data(await request.get(`${api}${studio}/assets`, { headers: adminHeaders })))
    .find(item => item.name === `Jasmine QA ${suffix}`);
  expect(JSON.stringify(catalog.creativeDocument)).toContain(uploaded.url);
  await page.getByRole("button", { name: "Assets", exact: true }).click();
  await asset.getByText("Details", { exact: true }).click();
  page.once("dialog", dialog => dialog.accept());
  await asset.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(asset).toHaveCount(0);
  expect((await request.get(new URL(uploaded.url, user).href)).ok()).toBe(true);
  const input = { templateId: id, title, eventType: "WEDDING", eventDate: "2028-11-18", eventTime: "17:00",
    groomName: "Dara Test", brideName: "Maly Test", venueName: "Garden Pavilion", venueAddress: "Phnom Penh",
    languageMode: "EN", visibility: "PUBLIC" };
  const denied = await host.post(`${api}/invitations`, { headers: hostHeaders, data: input });
  expect(denied.status()).toBe(403);
  expect((await denied.json()).code).toBe("PACKAGE_FEATURE_REQUIRED");

  grantFixtureAccess(owner, id);
  const event = await data(await host.post(`${api}/invitations`, { headers: hostHeaders, data: { ...input,
    contentJson: JSON.stringify({ creativeOverrides: { accent: "#dfc47d" } }) } }), 201);
  const hostContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await hostContext.addInitScript(origin => { if (location.origin === origin) localStorage.setItem("koupreng.lang", "en"); }, user);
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
  await verifyGuestGate(browser, event, guest, title, uploaded.url);
  const approved = await data(await request.get(`${api}${studio}/${id}`, { headers: adminHeaders }));
  expect(approved.activeVersionId).toBe(catalog.creativeVersionId);
  await request.dispose();
  await host.dispose();
});

async function verifyGuestGate(browser, event, guest, title, assetUrl) {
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
    const archivedPhoto = page.locator(`img[src="${assetUrl}"]`);
    await archivedPhoto.scrollIntoViewIfNeeded();
    await expect.poll(() => archivedPhoto.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByRole("region", { name: "Invitation content" })).toBeFocused();
    await page.getByRole("button", { name: "Replay opening" }).click();
    await page.getByRole("button", { name: "Skip opening" }).click();
    await expect(page.locator(".ci-opening")).toHaveCount(0);
    await context.close();
  }
}

test("Royal Botanical Heritage goes from editable starter to a personalized guest invitation", async ({ page, browser, playwright }) => {
  test.setTimeout(120000);
  test.skip(!process.env.CREATIVE_MYSQL || !process.env.CREATIVE_DB_USER, "Royal Botanical acceptance requires the disposable MySQL fixture");
  const request = await playwright.request.newContext();
  const adminHeaders = await signedIn(request, adminCredentials);
  const login = await request.post(`${api}/auth/login`, { data: hostCredentials });
  expect(login.ok()).toBeTruthy();
  const { accessToken, user: owner } = await login.json();
  const hostHeaders = { Authorization: `Bearer ${accessToken}` };
  const suffix = randomUUID().slice(0, 8);
  const title = `Royal Botanical Heritage ${suffix}`;

  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.goto(`${admin}/login?next=/templates/new`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/templates\/new$/);
  const starter = page.getByRole("button", { name: /Royal Botanical Heritage/ });
  await expect.poll(() => starter.locator("img").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await capture(page, "after-creation");
  await page.setViewportSize({ width: 390, height: 844 });
  await starter.click();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await capture(page, "after-creation-phone");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Template name").fill(title);
  await page.getByLabel("Catalog price").fill("12");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/\d+$/);
  const id = Number(page.url().split("/").at(-1));
  const panels = page.getByRole("navigation", { name: "Creative Studio panels" });
  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  await page.getByRole("button", { name: "Canvas", exact: true }).click();
  await expect(canvas.getByRole("heading", { name: "Dara & Maly" })).toBeVisible({ timeout: 15000 });
  await capture(page, "after-editor-phone");
  await page.setViewportSize({ width: 1440, height: 900 });
  await panels.getByRole("button", { name: "Fonts", exact: true }).click();
  await page.getByLabel("Font category").selectOption("khmer-body");
  await page.getByRole("button", { name: /Kantumruy Pro/ }).click();
  await expect.poll(() => canvas.locator(".creative-invitation").evaluate(node => getComputedStyle(node).fontFamily, null, { timeout: 3000 }), { timeout: 15000 })
    .toContain("Creative Kantumruy Pro");
  await page.getByLabel("Preview language").selectOption("KH");
  await expect(canvas.getByRole("heading", { name: "សិរីមង្គលអាពាហ៍ពិពាហ៍", exact: true })).toBeAttached();
  await expect.poll(() => canvas.locator(".creative-invitation").evaluate(async node => {
    const faces = await node.ownerDocument.fonts.load("16px 'Creative Kantumruy Pro'", "សុភមង្គល");
    return faces.some(face => face.status === "loaded");
  })).toBe(true);
  await capture(page, "after-editor-khmer-fonts");
  await page.getByLabel("Preview language").selectOption("EN");
  await page.getByRole("button", { name: "Toggle workspace theme" }).click();
  await expect(page.locator(".cs-edit")).toHaveAttribute("data-dark", "true");
  await capture(page, "after-editor-dark");
  await page.getByRole("button", { name: "Toggle workspace theme" }).click();
  await panels.getByRole("button", { name: "Assets", exact: true }).click();
  await page.getByRole("button", { name: "Preview Garnet lotus corner" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture(page, "after-editor-asset");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await panels.getByRole("button", { name: "Sections", exact: true }).click();
  await page.getByRole("button", { name: "Insert Oval monogram" }).click();
  await expect(canvas.locator('[data-creative-type="MONOGRAM"]')).toHaveCount(2);
  await panels.getByRole("button", { name: "Layers", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(canvas.locator('[data-creative-type="MONOGRAM"]')).toHaveCount(1);
  await panels.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByRole("button", { name: "Preview opening", exact: true }).click();
  await expect(canvas.getByRole("button", { name: "Open invitation" })).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await capture(page, "after-editor");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  const reloadedDraft = await data(await request.get(`${api}${studio}/${id}`, { headers: adminHeaders }));
  expect(reloadedDraft.document.theme.font).toBe("kantumruy-pro");
  await page.reload();
  await expect(canvas.locator(".creative-invitation")).toBeAttached({ timeout: 15000 });
  await expect.poll(() => canvas.locator(".creative-invitation").evaluate(node => getComputedStyle(node).fontFamily, null, { timeout: 3000 }), { timeout: 15000 })
    .toContain("Creative Kantumruy Pro");
  await page.getByRole("button", { name: "Validate", exact: true }).click();
  await expect(page.getByText("Ready to publish", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("button", { name: "Publish to catalog", exact: true }).click();
  await expect(page.getByText("Published", { exact: true })).toBeVisible();
  const listing = await data(await request.get(`${api}/templates/${id}`));
  expect(listing).toMatchObject({ premium: true, price: 12, currency: "USD", checkoutEligible: false });
  const history = await data(await request.get(`${api}${studio}/${id}/versions`, { headers: adminHeaders }));
  expect(history[0].id).toBe(listing.creativeVersionId);

  const input = { templateId: id, title: "Dara and Maly", eventType: "WEDDING", eventDate: "2028-11-18", eventTime: "17:00",
    groomName: "Dara Test", brideName: "Maly Test", venueName: "Garden Pavilion", venueAddress: "Phnom Penh",
    languageMode: "EN", visibility: "PUBLIC" };
  expect((await request.post(`${api}/invitations`, { headers: hostHeaders, data: input })).status()).toBe(403);
  grantFixtureAccess(owner, id);
  const event = await data(await request.post(`${api}/invitations`, { headers: hostHeaders, data: {
    ...input, contentJson: JSON.stringify({ creativeOverrides: { font: "noto-serif-khmer" } }),
  } }), 201);
  expect(event.creativeVersionId).toBe(listing.creativeVersionId);
  const guest = await data(await request.post(`${api}/invitations/${event.id}/guests`, { headers: hostHeaders,
    data: { guestName: "Royal Garden Guest", seatCount: 1 } }), 201);
  await data(await request.patch(`${api}/invitations/${event.id}/publish`, { headers: hostHeaders }));
  const guestUrl = `${user}/i/${event.slug}?token=${encodeURIComponent(guest.inviteToken)}`;

  for (const reducedMotion of ["no-preference", "reduce"]) {
    const context = await browser.newContext({ reducedMotion, viewport: { width: 390, height: 844 } });
    const view = await context.newPage();
    await view.route("https://maps.google.com/maps?**", route => route.fulfill({ contentType: "text/html", body: "<title>Map fixture</title>" }));
    await view.goto(guestUrl);
    const cover = view.locator(".ci-botanical-opening");
    await expect(cover.getByText("Royal Garden Guest", { exact: true })).toBeVisible();
    await expect.poll(() => cover.locator(".ci-botanical-landscape").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    const open = cover.getByRole("button", { name: "Open invitation" });
    if (reducedMotion === "no-preference") {
      const axe = await new AxeBuilder({ page: view }).include(".ci-botanical-opening").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(axe.violations.map(item => item.id)).toEqual([]);
      await capture(view, "guest-welcome");
    }
    await open.press("Enter");
    if (reducedMotion === "no-preference") {
      await expect(cover.getByRole("button", { name: "Skip opening" })).toBeFocused();
      await expect(cover.locator('[data-type="MONOGRAM"]')).toBeVisible();
      await capture(view, "guest-monogram", "allow");
      await expect(cover.locator('[data-type="TITLE_LOCKUP"]')).toBeVisible();
      await capture(view, "guest-ceremonial-title", "allow");
    }
    await expect(view.getByRole("region", { name: "Invitation content" })).toBeFocused({ timeout: 8000 });
    await expect(view.getByRole("heading", { name: "Dara Test & Maly Test" })).toBeVisible();
    await expect.poll(() => view.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await view.locator(".ci-botanical-menu summary").press("Enter");
    const menu = view.getByRole("navigation", { name: "Invitation sections" });
    await menu.getByRole("link", { name: "Venue" }).press("Enter");
    await expect(view.locator("#design-garden-venue")).toBeFocused();
    await expect(view.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", /Garden%20Pavilion/);
    await expect(view.locator('iframe[title="Venue map"]')).toHaveCount(0);
    await view.getByRole("button", { name: "Load venue map" }).click();
    await expect(view.locator('iframe[title="Venue map"]')).toHaveAttribute("src", /^https:\/\/maps\.google\.com\//);
    await view.getByRole("button", { name: "Hide map" }).click();
    const firstPhoto = view.locator(".ci-gallery-editorial button").first();
    await firstPhoto.click();
    await expect(view.getByRole("dialog", { name: /Photo gallery/ })).toBeVisible();
    await view.keyboard.press("ArrowRight");
    await expect(view.getByText("2 / 3")).toBeVisible();
    await view.keyboard.press("Escape");
    await expect(firstPhoto).toBeFocused();
    if (reducedMotion === "no-preference") {
      await view.locator("#design-garden-gallery").evaluate(node => node.scrollIntoView({ block: "center" }));
      await capture(view, "guest-gallery");
    }
    await view.getByRole("button", { name: "Replay opening" }).click();
    await expect(open).toBeFocused();
    await cover.getByRole("button", { name: "Skip opening" }).click();
    await expect(cover).toHaveCount(0);
    await context.close();
  }
  await request.dispose();
});

test("large private draft reconnects its live preview and supports pan and fit", async ({ page, playwright }) => {
  const request = await playwright.request.newContext();
  const headers = await signedIn(request, adminCredentials);
  const suffix = randomUUID().slice(0, 8);
  const components = Array.from({ length: 75 }, (_, index) => ({
    id: `note-${index}`, type: "HEADING", props: { text: `Atelier note ${index + 1}` },
  }));
  const draft = await data(await request.post(`${api}${studio}`, { headers, data: {
    name: `Atelier preview ${suffix}`, code: `atelier-preview-${suffix}`, category: "MODERN",
    supportedEventTypes: ["WEDDING"], supportedLanguages: ["EN", "KH"], premium: false, currency: "USD",
    document: { schemaVersion: 1, rendererMode: "creative", theme: {}, components },
  } }), 201);
  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.goto(`${admin}/login?next=/templates/${draft.template.id}`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  const previewRoute = `${user}/templates/creative-canvas/preview?*`;
  await page.route(previewRoute, route => route.abort("failed"));
  await page.locator("button[type=submit]").click();
  await expect(page.getByText("Connecting live preview…", { exact: true })).toBeVisible();
  const retry = page.getByRole("button", { name: "Retry preview" });
  await expect(retry).toBeVisible({ timeout: 12000 });
  await capture(page, "admin-preview-retry");
  await page.unroute(previewRoute);
  const start = Date.now();
  await retry.click();
  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  await expect(canvas.locator("[data-creative-node]")).toHaveCount(components.length);
  const reconnect = Date.now() - start;
  await page.getByRole("combobox", { name: "Zoom", exact: true }).selectOption("125");
  await page.getByRole("button", { name: "Pan canvas" }).click();
  const stage = page.getByRole("region", { name: "Scrollable canvas" });
  await stage.evaluate(node => node.scrollTo(0, 0));
  expect(await stage.evaluate(node => node.scrollHeight - node.clientHeight)).toBeGreaterThan(100);
  const overlay = page.locator(".cs-pan-overlay");
  const bounds = await overlay.boundingBox();
  const x = bounds.x + Math.min(160, bounds.width / 2);
  const y = bounds.y + 260;
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.matches(".cs-pan-overlay"), { x, y })).toBe(true);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 100, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => stage.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Fit canvas" }).click();
  await expect(page.getByRole("combobox", { name: "Zoom", exact: true })).toHaveValue("fit");
  expect(await stage.evaluate(node => node.scrollTop)).toBe(0);
  if (artifactPath) await writeFile(`${artifactPath}/large-draft-lab.json`, JSON.stringify({
    components: components.length, viewport: page.viewportSize(), reconnectAndRenderMs: reconnect, repetitions: 1,
  }, null, 2));
  await request.dispose();
});
