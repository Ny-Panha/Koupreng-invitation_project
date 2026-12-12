import { installGuestDashboardFixtures } from "./support/guestDashboardFixtures";
import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const user = { id: 7, fullName: "Dara Sok", email: "host@example.test", role: "USER" };
const invitation = { id: 42, title: "Dara & Sophea", status: "PUBLISHED", slug: "dara-sophea" };
const seedGuests = [
  { id: 501, guestName: "Sok Dara", companionName: "Srey Mom", phone: "012 345 678", guestGroup: "Groom Side", sideType: "Family", seatCount: 2, tableNumber: "A-01", sendStatus: "PENDING", note: "Vegetarian meal for one guest" },
  { id: 502, guestName: "Heng Thida", phone: "085 221 144", guestGroup: "Bride Side", sideType: "College Friend", seatCount: 1, sendStatus: "SENT" },
  { id: 503, guestName: "Chan Vicheka", phone: "096 788 009", guestGroup: "Groom Side", sideType: "Coworker", seatCount: 3, tableNumber: "B-04", sendStatus: "SENT" },
  { id: 504, guestName: "Meas Sopheak", phone: "070 445 566", guestGroup: "Bride Side", sideType: "Family", seatCount: 2, sendStatus: "RESPONDED" },
  { id: 505, guestName: "សុខ សុភា និងក្រុមគ្រួសារ", phone: "011 222 333", guestGroup: "Bride Side", sideType: "Family", seatCount: 4, sendStatus: "PENDING" },
  { id: 506, guestName: "Pich Rachana", phone: "", guestGroup: "Groom Side", sideType: "Friend", seatCount: 1, sendStatus: "OPENED" },
].map((guest) => ({ ...guest, inviteToken: `test-guest-${guest.id}` }));

async function setup(page, { lang = "en", empty = false, rejectFirstSave = false, eventType = "WEDDING" } = {}) {
  const state = { guests: empty ? [] : structuredClone(seedGuests), creates: 0, shares: [] };
  await page.addInitScript(({ user, lang }) => {
    const auth = JSON.stringify({ accessToken: `${btoa(JSON.stringify({ alg: "none" }))}.${btoa(JSON.stringify({ sub: String(user.id), exp: 4102268800 }))}.`, tokenType: "Bearer", expiresAt: "2100-01-01T00:00:00Z", user });
    sessionStorage.setItem("koupreng.auth", auth);
    localStorage.setItem("koupreng.auth", auth);
    localStorage.setItem("koupreng.lang", lang);
  }, { user, lang });
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ data }) });
    if (path.endsWith("/auth/me")) return json(user);
    if (path.endsWith("/auth/csrf")) return json({ token: "test-csrf-token" });
    if (path.endsWith("/i18n/messages")) return json({ messages: {} });
    if (path.endsWith("/invitations/42/access")) return json({ owner:true,permissions:[],ownerFeatures:["QR_INVITATIONS","GUEST_IMPORT"] });
    if (path.endsWith("/invitations/my")) return json([{ ...invitation, eventType }]);
    if (path.endsWith("/invitations/42")) return json({ ...invitation, eventType });
    if (path.endsWith("/42/rsvps")) return json(empty ? [] : [
      { id: 901, guestId: 503, responseStatus: "ATTENDING", attendeeCount: 3 },
      { id: 902, guestId: 504, responseStatus: "NOT_ATTENDING", attendeeCount: 0 },
    ]);
    if (path.endsWith("/42/check-in/list")) return json(empty ? [] : [{ guestId: 503, checkedInAt: "2026-12-15T10:00:00Z" }]);
    if (path.endsWith("/42/guests/export")) return route.fulfill({ contentType: "text/csv", body: "guestName,phone\nSok Dara,012345678\n" });
    if (/\/42\/delivery\/guests\/\d+\/mark-shared$/.test(path)) {
      const id = Number(path.split('/').at(-2));
      state.shares.push(id);
      state.guests = state.guests.map(guest => guest.id === id ? { ...guest, sendStatus: 'SENT' } : guest);
      return json(state.guests.find(guest => guest.id === id));
    }
    if (path.endsWith("/42/guests")) {
      if (route.request().method() === "POST") {
        state.creates++;
        if (rejectFirstSave && state.creates === 1) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Guest service unavailable. Try again." }) });
        const created = { ...route.request().postDataJSON(), id: 600 + state.creates, inviteToken: `test-created-${state.creates}` };
        state.guests.push(created);
        return json(created);
      }
      return json(state.guests);
    }
    if (/\/42\/guests\/\d+$/.test(path) && route.request().method() === "PUT") {
      const id = Number(path.split("/").at(-1));
      const updated = { ...state.guests.find((guest) => guest.id === id), ...route.request().postDataJSON() };
      state.guests = state.guests.map((guest) => guest.id === id ? updated : guest);
      return json(updated);
    }
    return json({});
  });
  state.rsvps = empty ? [] : [{ guestId:503,responseStatus:'ATTENDING',attendeeCount:3 },{ guestId:504,responseStatus:'NOT_ATTENDING',attendeeCount:0 }];
  state.checkIns = empty ? [] : [{ guestId:503,checkedInAt:'2026-12-15T10:00:00Z' }];
  await installGuestDashboardFixtures(page,state,42);
  await page.goto("/dashboard/invitations/42/guests", { waitUntil: 'domcontentloaded' });
  await expect(page.locator(".guest-list-panel .guest-total-badge")).toHaveText(String(state.guests.length));
  await expect(page.locator(".guest-record-row")).toHaveCount(state.guests.length);
  return state;
}

async function noOverflow(page) {
  const dimensions = await page.locator(".guest-workspace").evaluate((element) => ({ width: element.clientWidth, content: element.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.width + 1);
}

async function openGuestActions(page, row, name) {
  const label = "More actions: " + name;
  const trigger = row.getByRole("button", { name: label, exact: true });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const menu = page.getByRole("menu", { name: label, exact: true });
  await expect(menu).toBeVisible();
  return menu;
}

async function openQuickSharing(page, row, name) {
  const menu = await openGuestActions(page, row, name);
  await menu.getByRole("menuitem", { name: "Quick QR & link", exact: true }).click();
  return page.getByRole("dialog");
}

async function installSharingMocks(page) {
  await page.addInitScript(() => {
    window.guestClipboardWrites = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async text => {
        if (window.denyGuestCopy) throw new Error("Clipboard permission denied");
        window.guestClipboardWrites.push(text);
      } },
    });
    window.open = url => { window.guestTelegramUrl = url; return null; };
  });
}

for (const action of ["Copy Link", "Copy invitation message", "Share on Telegram"]) {
  test(`${action} marks the guest sent and persists after reload`, async ({ page }) => {
    test.setTimeout(45_000);
    await installSharingMocks(page);
    const state = await setup(page);
    const row = page.locator(".guest-record-row").filter({ hasText: "Sok Dara" });
    await openQuickSharing(page, row, "Sok Dara");
    await page.getByRole("dialog").getByRole("button", { name: action, exact: true }).click();
    await expect(row.locator(".k-status-badge")).toHaveText("Sent");
    expect(state.shares).toEqual([501]);
    if (action === "Share on Telegram") {
      expect(await page.evaluate(() => window.guestTelegramUrl)).toContain("https://t.me/share/url?");
    } else {
      const copies = await page.evaluate(() => window.guestClipboardWrites);
      expect(copies).toHaveLength(1);
      expect(copies[0]).toContain("test-guest-501");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(row.locator(".k-status-badge")).toHaveText("Sent");
    expect(state.shares).toEqual([501]);
  });
}

test("row Telegram and copy-message actions mark their own guests sent", async ({ page, context }) => {
  await installSharingMocks(page);
  await context.route("https://t.me/**", route => route.fulfill({ contentType: "text/html", body: "<title>Telegram share fixture</title>" }));
  const state = await setup(page);
  const telegramGuest = page.locator(".guest-record-row").filter({ hasText: "Sok Dara" });
  const telegramMenu = await openGuestActions(page, telegramGuest, "Sok Dara");
  const opened = context.waitForEvent("page");
  await telegramMenu.getByRole("menuitem", { name: "Share invitation for Sok Dara via Telegram", exact: true }).click();
  const popup = await opened;
  await popup.waitForURL(/^https:\/\/t\.me\/share\/url\?/);
  expect(new URL(popup.url()).searchParams.get("url")).toContain("test-guest-501");
  await popup.close();
  await expect(telegramGuest.locator(".k-status-badge")).toHaveText("Sent");
  const copiedGuest = page.locator(".guest-record-row").filter({ hasText: "សុខ សុភា" });
  await copiedGuest.getByRole("button", { name: /^More actions:/ }).click();
  await page.getByRole("menu", { name: /^More actions:/ }).getByRole("menuitem", { name: "Copy invitation message", exact: true }).click();
  await expect(copiedGuest.locator(".k-status-badge")).toHaveText("Sent");
  expect(state.shares).toEqual([501, 505]);
  expect(await page.evaluate(() => window.guestClipboardWrites)).toEqual([expect.stringContaining("test-guest-505")]);
});

test("a denied copy leaves the guest pending and a successful retry marks sent", async ({ page }) => {
  await installSharingMocks(page);
  const state = await setup(page);
  await page.evaluate(() => { window.denyGuestCopy = true; });
  const row = page.locator(".guest-record-row").filter({ hasText: "Sok Dara" });
  await openQuickSharing(page, row, "Sok Dara");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Copy Link", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Failed to copy link");
  await expect(row.locator(".k-status-badge")).toHaveText("Pending");
  expect(state.shares).toEqual([]);
  await page.evaluate(() => { window.denyGuestCopy = false; });
  await dialog.getByRole("button", { name: "Copy Link", exact: true }).click();
  await expect(row.locator(".k-status-badge")).toHaveText("Sent");
  expect(state.shares).toEqual([501]);
});

test("guest list filters intersect and reset; invitation and tools remain usable", async ({ page }, testInfo) => {
  await setup(page);
  const rows = page.locator(".guest-record-row");
  await expect(rows).toHaveCount(6);
  await expect(page.locator(".guest-list-panel")).toHaveCSS("opacity", "1");
  const addGuest = page.locator(".guest-header-actions").getByRole("button", { name: "Add guest", exact: true });
  await expect(addGuest).toBeVisible();
  await addGuest.click();
  const addDialog = page.getByRole("dialog", { name: "Add guest" });
  await expect(addDialog.getByRole("textbox", { name: "Guest name" })).toBeFocused();
  await addDialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(addGuest).toBeFocused();
  await expect(page.getByRole("link", { name: "Guest check-in" })).toHaveAttribute("href", "/dashboard/invitations/42/check-in");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".guest-invite-button").first()).toHaveCSS("white-space", "nowrap");
  await noOverflow(page);
  await page.screenshot({ path: testInfo.outputPath("guest-workspace.png"), fullPage: true });
  await page.getByRole("button", { name: /^To invite/ }).click();
  await expect(rows).toHaveCount(2);
  if (testInfo.project.name === "mobile-chromium") {
    await page.locator(".guest-filters").getByRole("button", { name: "Filters", exact: true }).click();
    const filters = page.getByRole("dialog", { name: "Guest filters" });
    await filters.getByRole("combobox", { name: "Group", exact: true }).selectOption("Bride Side");
    await filters.getByRole("button", { name: "Show guests", exact: true }).click();
  } else {
    await page.locator(".guest-filters").getByRole("combobox", { name: "Group", exact: true }).selectOption("Bride Side");
  }
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("សុខ សុភា");
  await page.getByRole("searchbox", { name: "Search name, group, phone..." }).fill("not-in-the-list");
  await expect(page.getByRole("heading", { name: "No matching guests found" })).toBeVisible();
  await page.locator(".guest-filters").getByRole("button", { name: "Clear filters" }).click();
  await expect(rows).toHaveCount(6);
  await page.getByRole("button", { name: /^Responded/ }).click();
  await expect(rows).toHaveCount(2);
  await page.getByRole("button", { name: /^Checked in/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Chan Vicheka");
  await page.getByRole("button", { name: /^All guests/ }).click();
  await openQuickSharing(page, rows.filter({ hasText: "Heng Thida" }), "Heng Thida");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").locator("svg").first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("guest-invitation-sharing.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Manage Groups" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Manage Categories" })).toHaveCount(0);
  if (testInfo.project.name === 'mobile-chromium') {
    for (const checkbox of await page.getByRole('checkbox', { name: /^Select guest:/ }).all()) await checkbox.check();
  } else await page.getByRole('checkbox', { name: 'Select all guests on this page' }).check();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export selected (6)" }).click();
  expect((await download).suggestedFilename()).toBe("selected-guests-42.csv");
});

test("editing a guest and marking an invitation sent update the list", async ({ page }) => {
  const state = await setup(page);
  const row = page.locator(".guest-record-row").filter({ hasText: "Sok Dara" });
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit guest" });
  await expect(dialog.getByRole("textbox", { name: "Phone number" })).toHaveValue("012 345 678");
  await expect(dialog.getByRole("textbox", { name: "Companion name" })).toHaveValue("Srey Mom");
  await expect(dialog.getByRole("combobox", { name: "Guest group" })).toHaveValue("Groom Side");
  await expect(dialog.getByRole("combobox", { name: "Category" })).toHaveValue("Family");
  await dialog.getByRole("textbox", { name: "Guest name", exact: true }).fill("Sok Dara Updated");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(row).toContainText("Sok Dara Updated");
  expect(state.guests.find((guest) => guest.id === 501)).toMatchObject({ tableNumber: "A-01", guestGroup: "Groom Side", sideType: "Family" });
  const menu = await openGuestActions(page, row, "Sok Dara Updated");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(row.getByRole("button", { name: "More actions: Sok Dara Updated", exact: true })).toBeFocused();
  await openGuestActions(page, row, "Sok Dara Updated");
  await menu.getByRole("menuitem", { name: "Record manual sharing", exact: true }).click();
  await expect(row.locator(".k-status-badge")).toHaveText("Sent");
  expect(state.shares).toEqual([501]);
  await page.getByRole("button", { name: /^To invite/ }).click();
  await expect(page.locator(".guest-record-row")).toHaveCount(1);
  await expect(page.locator(".guest-record-row")).not.toContainText("Sok Dara Updated");
});

test("guest entry keeps failed entries, validates seats, and stays ready for the next guest", async ({ page }, testInfo) => {
  const state = await setup(page, { rejectFirstSave: true });
  await page.locator(".guest-header-actions").getByRole("button", { name: "Add guest", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add guest" });
  const name = dialog.getByRole("textbox", { name: "Guest name", exact: true });
  await expect(name).toBeFocused();
  await dialog.getByRole("combobox", { name: "Guest group", exact: true }).selectOption("Bride Side");
  await dialog.getByRole("combobox", { name: "Category", exact: true }).selectOption("Family");
  await name.fill("New Wedding Guest");
  const seats = dialog.getByRole("spinbutton");
  await seats.fill("0");
  await dialog.getByRole("button", { name: "Save & add another", exact: true }).click();
  expect(state.creates).toBe(0);
  await seats.fill("2");
  await page.screenshot({ path: testInfo.outputPath("guest-add-form.png"), fullPage: true });
  await dialog.getByRole("button", { name: "Save & add another", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Guest service unavailable");
  await expect(name).toHaveValue("New Wedding Guest");
  await dialog.getByRole("button", { name: "Save & add another", exact: true }).click();
  await expect(name).toHaveValue("");
  await expect(name).toBeFocused();
  await expect(dialog).toBeVisible();
  await expect(page.locator(".guest-record-row").filter({ hasText: "New Wedding Guest" })).toHaveCount(1);
  expect(state.creates).toBe(2);
  expect(state.guests.find((guest) => guest.guestName === "New Wedding Guest")).toMatchObject({ phone: null, sendStatus: "PENDING", guestGroup: "Bride Side", sideType: "Family" });
  await noOverflow(page);
});

test("discarding a guest edit preserves the guest and existing extra details", async ({ page }) => {
  const state = await setup(page, { eventType: "CORPORATE" });
  const row = page.locator(".guest-record-row").filter({ hasText: "Sok Dara" });
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  const form = page.getByRole("dialog", { name: "Edit guest" });
  await form.getByRole("textbox", { name: "Guest name", exact: true }).fill("Unsaved change");
  await form.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Discard changes", exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(row).toContainText("Sok Dara");
  expect(state.guests.find(guest => guest.id === 501)).toMatchObject({ guestName: "Sok Dara", tableNumber: "A-01", companionName: "Srey Mom", seatCount: 2 });
});

test("Khmer guest list and form remain readable without overflowing", async ({ page }, testInfo) => {
  await setup(page, { lang: "km" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ភ្ញៀវ");
  await noOverflow(page);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath("guest-workspace-khmer.png"), fullPage: true });
  await page.locator(".guest-header-actions").getByRole("button", { name: "បន្ថែមភ្ញៀវ", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("textbox", { name: /ឈ្មោះភ្ញៀវ/ })).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("guest-add-form-khmer.png"), fullPage: true });
});

test("empty guest list offers adding and importing guests", async ({ page }, testInfo) => {
  await setup(page, { empty: true });
  await expect(page.getByRole("heading", { name: "No guests added yet" })).toBeVisible();
  await expect(page.locator(".guest-empty-actions").getByRole("button", { name: "Add guest", exact: true })).toBeVisible();
  await expect(page.locator(".guest-empty-actions").getByRole("button", { name: "Import", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("guest-empty-state.png"), fullPage: true });
  await page.locator(".guest-table-container").screenshot({ path: testInfo.outputPath("guest-empty-table.png") });
  await page.locator(".guest-header-actions").getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await noOverflow(page);
});

test("guest workspace adapts from small phones to wide desktops", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Viewport coverage uses the desktop browser with responsive widths.");
  await setup(page, { lang: "km" });
  for (const width of [375, 768, 1024, 1440, 1813, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const ledger = page.locator(".guest-ledger-layout");
    // The event navigation animates the available grid width at its breakpoints.
    await expect.poll(() => ledger.evaluate((node) => {
      const bounds = node.getBoundingClientRect();
      return Array.from(node.querySelectorAll(":scope > .pe-summary-grid, :scope > .guest-list-panel"), (section) => {
        const rect = section.getBoundingClientRect();
        return Math.abs(rect.left - bounds.left) <= 1 && Math.abs(rect.right - bounds.right) <= 1;
      });
    }), `Guest statistics and list edges align at ${width}px`).toEqual([true, true]);
    await noOverflow(page);
    await expect(page.locator(".guest-list-panel")).toHaveCSS("opacity", "1");
    const box = await page.locator(".guest-record-row").first().boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    await page.locator(".guest-list-heading").scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(`guest-viewport-${width}.png`) });
  }
});
