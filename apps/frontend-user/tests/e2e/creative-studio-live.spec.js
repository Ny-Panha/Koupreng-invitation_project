import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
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

test("native invitations keep their real renderer across Studio drafts and publication", async ({ page, browser, playwright }) => {
  test.setTimeout(120000);
  const request = await playwright.request.newContext();
  const headers = await signedIn(request, adminCredentials);
  const catalog = await data(await request.get(`${api}/admin/templates`, { headers }));
  const preview = await browser.newPage({ viewport: { width: 390, height: 760 }, reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1600, height: 1160 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.goto(`${admin}/login`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/\/login/);

  for (const code of ["khmer-celestial", "khmer-floral-gold", "royal-garden-cinematic"]) {
    const source = catalog.find(template => template.code === code);
    expect(source, `Register the native source ${code} in the disposable catalog`).toBeTruthy();
    const copyCode = `creative-native-qa-${randomUUID().slice(0, 8)}`;
    const duplicate = await data(await request.post(`${api}${studio}/${source.id}/duplicate`, {
      headers, data: { name: `${source.name} parity QA`, code: copyCode },
    }), 201);
    const id = duplicate.template.id;
    const draftUrl = `${api}${studio}/${id}`;
    const first = await data(await request.post(`${draftUrl}/publish`, { headers, data: { revision: duplicate.revision } }));
    await page.goto(`${admin}/templates/${id}`);
    const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
    const selector = `[data-template-id][data-template-renderer="${code}"]`;
    await expect(canvas.locator(selector)).toBeVisible();
    await expect(canvas.locator(".creative-invitation")).toHaveCount(0);
    await capture(page, `native-studio-${code}`);
    await preview.goto(`${user}/templates/${copyCode}/preview?embed=true&lang=en`);
    await expect(preview.locator(selector)).toBeVisible();
    if (artifactPath) {
      const entrance = { "khmer-celestial": ".kc-root", "khmer-floral-gold": ".kfg-invitation",
        "royal-garden-cinematic": ".tpl-royal-garden" }[code];
      await expect(canvas.locator(entrance)).toBeVisible();
      await expect(preview.locator(entrance)).toBeVisible();
      const awaitCover = locator => locator.evaluate(async node => {
        const doc = node.ownerDocument;
        await doc.fonts.ready;
        await Promise.all([...node.querySelectorAll("img")].filter(img => img.loading !== "lazy")
          .map(img => img.decode().catch(() => {})));
      });
      await Promise.all([awaitCover(canvas.locator(entrance)), awaitCover(preview.locator(entrance))]);
      await page.locator('iframe[title="Live invitation preview"]').screenshot({ path: `${artifactPath}/parity-studio-${code}.png`, animations: "disabled" });
      await capture(preview, `parity-preview-${code}`);
    }
    await preview.goto(`${user}/templates/${copyCode}/preview?embed=true&open=true&lang=en`);
    await expect(preview.locator(selector)).toBeVisible();
    const schedule = preview.locator('[data-section-key="schedule"], [data-tx-section="schedule"]');
    await expect(schedule).toBeVisible();
    await capture(preview, `native-public-${code}`);

    let guestUrl;
    if (code === "khmer-celestial" && process.env.CREATIVE_MYSQL) {
      const ownerResponse = await request.post(`${api}/auth/register`, { data: {
        fullName: "Celestial QA Host", email: `native-${randomUUID().slice(0, 8)}@example.test`, password: hostCredentials.password,
      } });
      expect(ownerResponse.ok()).toBeTruthy();
      const { accessToken, user: owner } = await ownerResponse.json();
      const ownerHeaders = { Authorization: `Bearer ${accessToken}` };
      if (duplicate.template.premium) grantFixtureAccess(owner, id);
      const event = await data(await request.post(`${api}/invitations`, { headers: ownerHeaders, data: {
        templateId: id, title: "Celestial fixture wedding", eventType: "WEDDING", eventDate: "2028-11-18", eventTime: "17:00",
        groomName: "Dara Test", brideName: "Maly Test", venueName: "Garden Pavilion", venueAddress: "Phnom Penh",
        languageMode: "EN", visibility: "PUBLIC",
        contentJson: JSON.stringify({ schedule: [{ id: "test-ceremony", title: "Fixture ceremony", time: "17:30" }] }),
      } }), 201);
      expect(event.creativeVersionId).toBe(first.activeVersionId);
      await data(await request.patch(`${api}/invitations/${event.id}/publish`, { headers: ownerHeaders }));
      guestUrl = `${user}/i/${event.slug}`;
    }

    await page.getByRole("button", { name: "Wedding program", exact: true }).click();
    await page.getByLabel("Show this section when it has content").uncheck();
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect.poll(async () => (await data(await request.get(draftUrl, { headers }))).document.nativeVisibility?.schedule).toBe(false);
    const unchanged = await data(await request.get(`${api}/templates/${id}`));
    expect(unchanged.creativeVersionId).toBe(first.activeVersionId);
    expect(JSON.parse(unchanged.creativeDocument).nativeVisibility?.schedule).toBeUndefined();
    await page.reload();
    await page.getByRole("button", { name: "Wedding program", exact: true }).click();
    await expect(page.getByLabel("Show this section when it has content")).not.toBeChecked();
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await page.getByRole("button", { name: "Publish to catalog", exact: true }).click();
    await expect.poll(async () => (await data(await request.get(`${api}/templates/${id}`))).creativeVersionId).not.toBe(first.activeVersionId);
    await preview.reload();
    await expect(preview.locator(selector)).toBeVisible();
    await expect(schedule).toHaveCount(0);
    if (guestUrl) {
      await preview.goto(guestUrl);
      await expect(preview.locator(selector)).toBeVisible();
      await capture(preview, `native-guest-${code}`);
    }
    await data(await request.patch(`${api}/admin/templates/${id}/deactivate`, { headers }));
    expect((await request.get(`${api}/templates/${id}`)).status()).toBe(404);
  }
  await preview.close();
  await request.dispose();
});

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
  await expect(canvas.getByRole("heading", { name: "Wedding Invitation", exact: true })).toBeVisible({ timeout: 15000 });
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
  await panels.getByRole("button", { name: "Layers", exact: true }).click();
  const monograms = page.getByRole("button", { name: "Monogram scene", exact: true });
  await expect(monograms).toHaveCount(2);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(monograms).toHaveCount(1);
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
  await data(await request.patch(`${api}/admin/templates/${id}/featured`, { headers: adminHeaders, data: { featured: true } }));
  const discovery = await browser.newPage({ viewport: { width: 1200, height: 800 }, reducedMotion: "reduce" });
  for (const [path, label] of [["/", "home"], ["/templates", "catalog"]]) {
    await discovery.goto(`${user}${path}`);
    await expect(discovery.getByText(title, { exact: true }).first()).toBeVisible();
    await capture(discovery, `botanical-${label}`);
  }
  await discovery.addInitScript(() => localStorage.setItem("koupreng.lang", "en"));
  await discovery.goto(`${user}/login`);
  await discovery.locator('input[autocomplete="username"]').fill(hostCredentials.identifier);
  await discovery.locator('input[autocomplete="current-password"]').fill(hostCredentials.password);
  await discovery.locator('.auth-form button[type="submit"]').click();
  await expect(discovery).not.toHaveURL(/\/login/);
  await discovery.goto(`${user}/templates/browse?q=${encodeURIComponent(title)}`);
  await expect(discovery.getByText(title, { exact: true }).first()).toBeVisible();
  await capture(discovery, "botanical-browse");
  await discovery.goto(`${user}/app/events/new?template=${encodeURIComponent(listing.code)}`);
  await expect(discovery.getByText(title, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await capture(discovery, "botanical-event-selection");
  await discovery.goto(`${user}/templates/${listing.code}?embed=demo`);
  await expect(discovery.locator(".ci-botanical-opening")).toBeVisible();
  await capture(discovery, "botanical-public-demo");
  await discovery.close();
  const history = await data(await request.get(`${api}${studio}/${id}/versions`, { headers: adminHeaders }));
  expect(history[0].id).toBe(listing.creativeVersionId);

  const input = { templateId: id, title: "Dara and Maly", eventType: "WEDDING", eventDate: "2028-11-18", eventTime: "17:00",
    groomName: "Dara Test", brideName: "Maly Test", venueName: "Garden Pavilion", venueAddress: "Phnom Penh",
    languageMode: "EN", visibility: "PUBLIC" };
  expect((await request.post(`${api}/invitations`, { headers: hostHeaders, data: input })).status()).toBe(403);
  grantFixtureAccess(owner, id);
  const event = await data(await request.post(`${api}/invitations`, { headers: hostHeaders, data: {
    ...input, contentJson: JSON.stringify({ creativeOverrides: { font: "noto-serif-khmer" },
      family: { groomParents: ["Dara family"], brideParents: ["Maly family"] },
      schedule: [{ id: "fixture-ceremony", title: "Family ceremony", time: "17:30", day: 1 }],
    }),
  } }), 201);
  expect(event.creativeVersionId).toBe(listing.creativeVersionId);
  const photos = ["botanical-heritage-pavilion.webp", "botanical-heritage-offerings.webp", "botanical-heritage-mountain-garden.webp"];
  const form = new FormData();
  for (const name of photos) {
    const file = fileURLToPath(new URL(`../../public/creative-assets/${name}`, import.meta.url));
    const bytes = await readFile(file);
    form.append("files", new Blob([bytes], { type: "image/webp" }), name);
  }
  expect((await request.post(`${api}/invitations/${event.id}/media/gallery`, { headers: hostHeaders, multipart: form })).ok()).toBeTruthy();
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
      await expect(cover.locator('[data-scene="landscape"]')).toBeVisible({ timeout: 9000 });
      await expect(cover.getByRole("heading", { name: "Save the Date" })).toBeVisible();
      await expect.poll(() => cover.locator('[data-scene="landscape"]').evaluate(node => getComputedStyle(node).opacity)).toBe("1");
      await capture(view, "guest-landscape", "allow");
      await expect(cover.locator('[data-type="MONOGRAM"]')).toBeVisible({ timeout: 15000 });
      await expect.poll(() => cover.locator(".ci-gate-posts").evaluate(node => node.complete && node.naturalWidth > 0)).toBe(true);
      await expect.poll(() => cover.locator(".ci-gate-leaf-left").evaluate(node => Math.abs(new DOMMatrix(getComputedStyle(node).transform).m13))).toBeGreaterThan(.3);
      await capture(view, "guest-monogram", "allow");
      await expect(cover.locator('[data-type="TITLE_LOCKUP"]')).toHaveCount(0);
    }
    await expect(view.getByRole("region", { name: "Invitation content" })).toBeFocused({ timeout: 12000 });
    await expect(view.getByRole("heading", { name: "Dara Test", exact: true })).toBeVisible();
    await expect(view.getByRole("heading", { name: "Maly Test", exact: true })).toBeVisible();
    await expect.poll(() => view.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await view.getByRole("button", { name: "Open section menu" }).press("Enter");
    const menu = view.getByRole("dialog", { name: "Invitation sections" });
    await expect(menu).toBeVisible();
    if (reducedMotion === "no-preference") await capture(view, "guest-section-menu");
    await menu.getByRole("link", { name: "Venue" }).press("Enter");
    await expect(view.locator("#design-garden-venue")).toBeFocused();
    await expect(view.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", /Garden%20Pavilion/);
    await expect(view.locator('iframe[title="Venue map"]')).toHaveCount(0);
    await view.getByRole("button", { name: "Load venue map" }).click();
    await expect(view.locator('iframe[title="Venue map"]')).toHaveAttribute("src", /^https:\/\/maps\.google\.com\//);
    await view.getByRole("button", { name: "Hide map" }).click();
    await view.getByRole("button", { name: "Pause effects" }).click();
    await expect(view.getByRole("button", { name: "Resume effects" })).toHaveAttribute("aria-pressed", "true");
    const firstPhoto = view.locator(".ci-gallery-editorial button").first();
    await firstPhoto.scrollIntoViewIfNeeded();
    await expect.poll(() => firstPhoto.locator("img").evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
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
    await expect(cover.getByRole("button", { name: "Invitation details" })).toHaveCount(0);
    await open.press("Enter");
    if (reducedMotion === "no-preference") await cover.getByRole("button", { name: "Skip opening" }).press("Enter");
    await expect(cover).toHaveCount(0);
    await context.close();
  }
  const copyDraft = await data(await request.post(`${api}${studio}/${id}/duplicate`, {
    headers: adminHeaders, data: { name: `${title} draft copy` },
  }), 201);
  expect(copyDraft.document).toEqual(reloadedDraft.document);
  await page.goto(`${admin}/templates/${copyDraft.template.id}`);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Delete draft template" }).click();
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  await expect(page).toHaveURL(/\/templates$/);
  expect((await request.get(`${api}/admin/templates/${copyDraft.template.id}`, { headers: adminHeaders })).status()).toBe(404);
  expect((await request.delete(`${api}/admin/templates/${id}`, { headers: adminHeaders })).status()).toBe(409);
  await page.goto(`${admin}/templates/${id}`);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Archive template" }).click();
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(page).toHaveURL(/\/templates$/);
  expect((await request.get(`${api}/templates/${id}`)).status()).toBe(404);
  const archivedGuest = await browser.newPage({ reducedMotion: "reduce" });
  await archivedGuest.goto(guestUrl);
  await expect(archivedGuest.getByText("Royal Garden Guest", { exact: true })).toBeVisible();
  await archivedGuest.close();
  await request.dispose();
});

test("Pink Palace Editorial publishes an independent design and renders a personalized wedding", async ({ page, browser, playwright }) => {
  test.setTimeout(180000);
  test.skip(!process.env.CREATIVE_MYSQL || !process.env.CREATIVE_DB_USER, "Pink Palace acceptance requires the disposable MySQL fixture");
  const request = await playwright.request.newContext();
  const adminHeaders = await signedIn(request, adminCredentials);
  const login = await request.post(`${api}/auth/login`, { data: hostCredentials });
  expect(login.ok()).toBe(true);
  const { accessToken, user: owner } = await login.json();
  const hostHeaders = { Authorization: `Bearer ${accessToken}` };
  const suffix = randomUUID().slice(0, 8);
  const title = `Pink Palace Editorial ${suffix}`;
  const code = `creative-pink-palace-editorial-${suffix}`;
  const botanical = () => request.get(`${api}/templates/slug/creative-botanical-heritage`);
  const original = await botanical();
  const originalCatalog = { status: original.status(), body: (await original.json()).data };

  await page.addInitScript(() => localStorage.setItem("koupreng.admin.lang", "en"));
  await page.goto(`${admin}/login?next=/templates/new`);
  await page.locator("#identifier").fill(adminCredentials.identifier);
  await page.locator("#password").fill(adminCredentials.password);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/templates\/new$/);
  await page.getByRole("button", { name: /Pink Palace Editorial/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Template name").fill(title);
  await page.getByLabel("Catalog price").fill("12");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/templates\/\d+$/);
  const id = Number(page.url().split("/").at(-1));
  if (originalCatalog.body) expect(id).not.toBe(originalCatalog.body.id);
  expect((await request.get(`${api}/templates/${id}`)).status()).toBe(404);
  expect((await request.get(`${api}${studio}/${id}`, { headers: hostHeaders })).status()).toBe(403);

  const canvas = page.frameLocator('iframe[title="Live invitation preview"]');
  await expect(canvas.locator(".pp-content-monogram")).toBeAttached({ timeout: 15000 });
  await capture(page, "pink-palace-editor");
  const panels = page.getByRole("navigation", { name: "Creative Studio panels" });
  await panels.getByRole("button", { name: "Motion", exact: true }).click();
  await page.getByRole("button", { name: "Doors", exact: true }).click();
  await expect(canvas.locator('.pp-opening[data-seeking="true"]')).toBeVisible();
  await expect.poll(() => canvas.locator('.pp-opening [data-slot="door-left"]').evaluate(node => getComputedStyle(node).transform)).toMatch(/^matrix3d/);
  await capture(page, "pink-palace-editor-door", "allow");
  await page.getByRole("button", { name: "Names", exact: true }).click();
  await expect(canvas.locator('.pp-opening')).toHaveAttribute("data-seek-position", "4800");
  await expect(canvas.locator(".pp-names strong").first()).toHaveCSS("opacity", "1");
  await capture(page, "pink-palace-editor-names", "allow");
  await page.getByRole("button", { name: "Cover", exact: true }).click();
  await expect(canvas.locator('.pp-opening')).toHaveAttribute("data-seek-position", "0");
  await expect(canvas.locator(".pp-names")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit palace layers and timing" }).click();
  await page.getByLabel(/door swing angle/i).fill("74");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  const draft = await data(await request.get(`${api}${studio}/${id}`, { headers: adminHeaders }));
  expect(draft.document.components.find(node => node.type === "PALACE_STAGE").props.doorAngle).toBe(74);
  await page.reload();
  await expect(canvas.locator(".pp-content-monogram")).toBeAttached({ timeout: 15000 });
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("button", { name: "Publish to catalog", exact: true }).click();
  await expect(page.getByText("Published", { exact: true })).toBeVisible();
  const listing = await data(await request.get(`${api}/templates/${id}`));
  expect(listing).toMatchObject({ code, premium: true, price: 12 });
  await data(await request.patch(`${api}/admin/templates/${id}/featured`, { headers: adminHeaders, data: { featured: true } }));

  const discovery = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await discovery.addInitScript(() => localStorage.setItem("koupreng.lang", "en"));
  for (const path of ["/", "/templates"]) {
    await discovery.goto(`${user}${path}`);
    await expect(discovery.getByText(title, { exact: true }).first()).toBeVisible();
  }
  await discovery.goto(`${user}/login`);
  await discovery.locator('input[autocomplete="username"]').fill(hostCredentials.identifier);
  await discovery.locator('input[autocomplete="current-password"]').fill(hostCredentials.password);
  await discovery.locator('.auth-form button[type="submit"]').click();
  await expect(discovery).not.toHaveURL(/\/login/);
  await discovery.goto(`${user}/templates/browse?q=${encodeURIComponent(title)}`);
  await expect(discovery.getByText(title, { exact: true }).first()).toBeVisible();
  await discovery.goto(`${user}/app/events/new?template=${code}`);
  await expect(discovery.getByText(title, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await discovery.setViewportSize({ width: 390, height: 844 });
  await discovery.goto(`${user}/templates/${code}?embed=demo`);
  await expect(discovery.locator(".pp-opening")).toBeVisible();
  await expect.poll(() => discovery.locator('.pp-opening [data-slot="arch"] img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await discovery.evaluate(() => document.fonts.ready.then(() => null));
  await capture(discovery, "pink-palace-poster");
  await discovery.getByRole("button", { name: "Read in Khmer" }).press("Enter");
  await expect(discovery.locator(".creative-invitation")).toHaveAttribute("lang", "km");
  await capture(discovery, "pink-palace-khmer");
  for (const [width, height] of [...viewports, [375, 812]]) {
    await discovery.setViewportSize({ width, height });
    const open = discovery.locator(".pp-open");
    const position = await open.boundingBox();
    expect(position?.height).toBeGreaterThanOrEqual(44);
    expect(position.y + position.height).toBeLessThanOrEqual(height);
    const openingLabel = await open.locator("span[data-single-line]").evaluate(label => {
      const text = new Range();
      text.selectNodeContents(label);
      return { lines: text.getClientRects().length, text: label.textContent };
    });
    expect(openingLabel).toEqual({ lines: 1, text: "សូមគោរពអញ្ចើញ" });
    expect(await open.evaluate(button => getComputedStyle(button, "::before").content)).toBe("none");
    if (width <= 600 && height >= 610) {
      const title = await discovery.locator(".pp-closed-title").boundingBox();
      const guest = await discovery.locator(".pp-closed-guest").boundingBox();
      expect(title.y).toBeGreaterThanOrEqual(height * .18);
      expect(guest.y - title.y - title.height).toBeGreaterThan(24);
      expect(guest.y - title.y - title.height).toBeLessThan(height * .31);
    }
    expect(await discovery.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
  await discovery.setViewportSize({ width: 390, height: 844 });
  await discovery.emulateMedia({ reducedMotion: "reduce" });
  await expect(discovery.locator(".pp-guest-plaque")).toHaveText("លោក រ៉ាន់ ខេវិន និងគ្រួសារ");
  await expect(discovery.locator(".pp-guest-plaque strong")).toHaveCSS("font-family", /Creative Kantumruy Pro/);
  const phnomPenh = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Phnom_Penh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const demoDate = new Date(Date.parse(`${phnomPenh}T00:00:00Z`) + 20 * 86400000).toISOString().slice(0, 10);
  await discovery.locator(".pp-open").press("Enter");
  await expect(discovery.locator(".pp-formal-date time")).toHaveAttribute("datetime", demoDate);
  await expect(discovery.locator(".pp-formal-date h2")).toContainText("វេលាម៉ោង ៥:៣០ ល្ងាច");
  await expect(discovery.locator(".pp-date-lunar")).toHaveText(/^ត្រូវហ្នឹងថ្ងៃ.*ពុទ្ធសករាជ [០-៩]{4}$/);
  const firstDay = discovery.locator(".kp-program-day").first();
  await expect(firstDay.locator(".pp-agenda-stream")).toHaveCount(1);
  await expect(firstDay.locator("h4").first()).toHaveCSS("font-family", /Creative Moulpali/);
  await expect(firstDay.locator(".pp-agenda-stream")).toHaveAttribute("d", /^M[^M]+C[^M]+C/);
  await expect(discovery.locator(".pp-demo-wishes li")).toHaveCount(3);
  await expect(discovery.locator('[data-demo-wedding-gift]')).toContainText('DEMO');
  await expect(discovery.locator('[data-demo-wedding-gift] svg, [data-demo-wedding-gift] img[src="/__local-demo/gift-qr.jpg"]')).toHaveCount(1);
  const rsvp = discovery.locator('.pub-rsvp-live[data-appearance="palace"]');
  await rsvp.getByLabel("ឈ្មោះភ្ញៀវ", { exact: true }).fill("ភ្ញៀវគំរូ");
  await rsvp.getByRole("button", { name: "បន្ថែមចំនួនភ្ញៀវ" }).click();
  await expect(rsvp.getByRole("spinbutton")).toHaveValue("2");
  await rsvp.getByText("មិនអាចចូលរួម", { exact: true }).click();
  await expect(rsvp.getByRole("radio", { name: "មិនអាចចូលរួម", exact: true })).toBeChecked();
  await expect(rsvp.getByRole("spinbutton")).toBeDisabled();
  await rsvp.getByRole("button", { name: "ផ្ញើ RSVP" }).click();
  await expect(rsvp.getByRole("status")).toContainText("នេះជាគំរូ");
  await expect(rsvp.locator("#rsvp-checkin-qr")).toHaveCount(0);
  await discovery.close();

  const input = { templateId: id, title: "Dara and Soriya", eventType: "WEDDING", eventDate: "2028-11-19", eventTime: "17:00",
    groomName: "Dara Test", brideName: "Soriya Test", venueName: "Palace Garden", venueAddress: "Phnom Penh",
    languageMode: "EN", visibility: "PUBLIC" };
  expect((await request.post(`${api}/invitations`, { headers: hostHeaders, data: input })).status()).toBe(403);
  grantFixtureAccess(owner, id);
  const event = await data(await request.post(`${api}/invitations`, { headers: hostHeaders, data: {
    ...input, contentJson: JSON.stringify({ invitationStyleV1: { groomShortNameEn: "Dara", brideShortNameEn: "Soriya" },
      family: { groomParents: ["Dara family"], brideParents: ["Soriya family"] },
      schedule: [{ id: "palace-blessing", title: "Family blessing", time: "17:30", day: 1 }],
    }),
  } }), 201);
  expect(event.creativeVersionId).toBe(listing.creativeVersionId);
  const guest = await data(await request.post(`${api}/invitations/${event.id}/guests`, { headers: hostHeaders,
    data: { guestName: "Honored Palace Guest", seatCount: 1 } }), 201);
  await data(await request.patch(`${api}/invitations/${event.id}/publish`, { headers: hostHeaders }));
  const guestUrl = `${user}/i/${event.slug}?token=${encodeURIComponent(guest.inviteToken)}`;
  const guestContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const view = await guestContext.newPage();
  await view.goto(guestUrl);
  const cover = view.locator(".pp-opening");
  await expect(cover.getByText("Honored Palace Guest", { exact: true })).toBeVisible();
  await expect(cover.locator(".pp-cover-meta svg")).toHaveCount(2);
  await expect(cover.locator('[data-creature="bird"]')).toHaveCount(12);
  await expect(cover.locator('[data-creature="butterfly"]')).toHaveCount(12);
  await expect(cover.locator('[data-position="cover-drape"], [data-position^="trail"]')).toHaveCount(3);
  await expect(cover.locator('[data-position="hem"]')).toBeAttached();
  const outerBackground = await view.locator(".creative-invitation").evaluate(node => getComputedStyle(node).backgroundColor);
  await expect.poll(() => view.locator("audio").evaluate(node => node.paused)).toBe(true);
  const audit = await new AxeBuilder({ page: view }).include(".pp-opening").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(audit.violations.map(violation => violation.id)).toEqual([]);
  await capture(view, "pink-palace-guest-cover");
  await cover.getByRole("button", { name: "Open invitation" }).press("Enter");
  await expect(view.getByRole("button", { name: "Skip opening" })).toBeFocused();
  await expect(cover.locator(".pp-names strong")).toHaveText(["Dara", "Soriya"]);
  await expect(cover.locator(".pp-forward-scene")).toHaveCSS("animation-name", "pp-frame-forward");
  await expect(cover.locator(".pp-entrance-glint")).toHaveCount(10);
  const details = view.locator(".ci-composition");
  const stagedDetails = await details.elementHandle();
  await expect(details).toHaveAttribute("inert", "");
  await expect(view.getByRole("region", { name: "Invitation content" })).toBeFocused({ timeout: 12000 });
  expect(await details.evaluate((node, staged) => node === staged && !node.inert, stagedDetails)).toBe(true);
  await expect(view.locator(".pp-formal-date h2")).toHaveText("19 November 2028 at 5:00 PM");
  await expect(view.locator(".pp-date-lunar")).toHaveCount(0);
  await expect(view.locator(".pp-demo-wishes, .pp-demo-gift")).toHaveCount(0);
  await stagedDetails.dispose();
  expect(await view.locator(".creative-invitation").evaluate(node => getComputedStyle(node).backgroundColor)).toBe(outerBackground);
  const formalOrder = await details.locator(".ci-group[data-palace-formal] > *").evaluateAll(nodes => nodes.map(node => node.id || node.className));
  expect(formalOrder).toEqual(["design-palace-family", "design-palace-intro-title", "design-palace-wording", "pp-formal-couple",
    "design-palace-date-divider", "design-palace-event-date"]);
  const readingInsets = await view.locator(".pp-reading-content").evaluate(node => {
    const reading = node.getBoundingClientRect();
    const composition = node.parentElement.getBoundingClientRect();
    return [reading.left - composition.left, composition.right - reading.right];
  });
  expect(Math.min(...readingInsets)).toBeGreaterThan(32);
  const scrollPositions = await view.locator(".pp-reading-content").evaluate(async reading => {
    const frame = reading.parentElement.querySelector(".pp-fixed-facade");
    const paper = reading.parentElement.querySelector(':scope > [data-part="paper"]');
    const measure = async top => {
      window.scrollTo({ top, behavior: "instant" });
      await new Promise(requestAnimationFrame);
      return {
        frame: frame.getBoundingClientRect().top,
        paper: paper.getBoundingClientRect().top,
        reading: reading.getBoundingClientRect().top,
      };
    };
    return [await measure(160), await measure(560), await measure(160), await measure(0)];
  });
  const [initial, scrolled, returned] = scrollPositions;
  expect(scrolled.frame).toBeCloseTo(initial.frame, 0);
  expect(scrolled.paper).toBeCloseTo(initial.paper, 0);
  expect(initial.reading - scrolled.reading).toBeCloseTo(400, 0);
  expect(returned).toEqual(initial);
  await expect(view.getByText("Family blessing", { exact: true })).toBeVisible();
  const pauseEffects = view.getByRole("button", { name: "Pause effects" });
  await pauseEffects.click();
  await expect(view.locator(".pp-flight")).toHaveCount(0);
  await pauseEffects.click();
  await expect(view.locator('.pp-flight[data-creature="bird"]')).toHaveCount(12);
  await expect(view.locator('.pp-flight[data-creature="butterfly"]')).toHaveCount(12);
  await expect(view.locator(".pp-garden-glint")).toHaveCount(12);
  await expect(view.locator('.ci-composition img[src*="pink-palace-memory"]')).toHaveCount(0);
  await expect.poll(() => view.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await capture(view, "pink-palace-guest-invitation");
  await view.getByRole("button", { name: "Invitation sections" }).press("Enter");
  await expect(view.getByRole("dialog", { name: "Invitation sections" }).getByRole("link", { name: "The Venue" })).toBeVisible();
  await view.keyboard.press("Escape");
  await expect(view.getByRole("button", { name: "Invitation sections" })).toBeFocused();
  const copy = await data(await request.post(`${api}${studio}/${id}/duplicate`, {
    headers: adminHeaders, data: { name: `${title} draft copy` },
  }), 201);
  expect(copy.template.id).not.toBe(id);
  expect(copy.document).toEqual(draft.document);
  await page.goto(`${admin}/templates/${copy.template.id}`);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Delete draft template" }).click();
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  await expect(page).toHaveURL(/\/templates$/);
  const history = await data(await request.get(`${api}${studio}/${id}/versions`, { headers: adminHeaders }));
  expect(history[0].id).toBe(listing.creativeVersionId);
  const publishedDraft = await data(await request.get(`${api}${studio}/${id}`, { headers: adminHeaders }));
  const updatedDocument = { ...draft.document, opening: { ...draft.document.opening, title: "A wedding in spring" } };
  const revision = version => request.put(`${api}${studio}/${id}`, { headers: adminHeaders,
    data: { name: title, revision: version, document: updatedDocument } });
  expect((await revision(draft.revision)).status()).toBe(409);
  const revised = await data(await revision(publishedDraft.revision));
  const second = await data(await request.post(`${api}${studio}/${id}/publish`, { headers: adminHeaders, data: { revision: revised.revision } }));
  expect(second.activeVersionId).not.toBe(listing.creativeVersionId);
  const newerEvent = await data(await request.post(`${api}/invitations`, { headers: hostHeaders,
    data: { ...input, title: "Another Palace wedding" } }), 201);
  expect(newerEvent.creativeVersionId).toBe(second.activeVersionId);
  await view.emulateMedia({ reducedMotion: "reduce" });
  await view.goto(guestUrl);
  await expect(cover.getByRole("heading", { name: "The Wedding Invitation" })).toBeVisible();
  await cover.getByRole("button", { name: "Open invitation" }).press("Enter");
  await expect(view.getByRole("region", { name: "Invitation content" })).toBeFocused();
  const restored = await data(await request.post(`${api}${studio}/${id}/versions/${listing.creativeVersionId}/restore?activate=true`, {
    headers: adminHeaders, data: { revision: second.revision },
  }));
  expect(restored.activeVersionId).toBe(listing.creativeVersionId);
  expect((await request.delete(`${api}/admin/templates/${id}`, { headers: adminHeaders })).status()).toBe(409);
  await page.goto(`${admin}/templates/${id}`);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Archive template" }).click();
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(page).toHaveURL(/\/templates$/);
  expect((await request.get(`${api}/templates/${id}`)).status()).toBe(404);
  await view.goto(guestUrl);
  await expect(cover.getByText("Honored Palace Guest", { exact: true })).toBeVisible();
  const current = await botanical();
  expect({ status: current.status(), body: (await current.json()).data }).toEqual(originalCatalog);
  await guestContext.close();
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
