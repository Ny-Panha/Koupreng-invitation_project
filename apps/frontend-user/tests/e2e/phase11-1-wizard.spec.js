import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const TEST_TOKEN = [
  "eyJhbGciOiJub25lIn0",
  "eyJleHAiOjQxMDIyNjg4MDB9",
  "",
].join(".");

const mockTemplate = {
  id: 30,
  code: "event-essential",
  slug: "event-essential",
  name: "Event Essential",
  category: "MINIMALIST",
  status: "ACTIVE",
  premium: false,
  price: 0,
  currency: "USD",
  thumbnailUrl: "/templates/event-essential.svg",
  supportedEventTypes: ["WEDDING", "ENGAGEMENT", "BIRTHDAY", "ANNIVERSARY", "CORPORATE", "OTHER"],
  supportedLanguages: ["KH", "EN", "BOTH"],
};

const mockCelestial = {
  id: 50,
  code: "khmer-celestial",
  slug: "khmer-celestial",
  name: "Khmer Celestial",
  category: "TRADITIONAL",
  status: "ACTIVE",
  premium: false,
  price: 0,
  currency: "USD",
  thumbnailUrl: "/templates/khmer-celestial.svg",
  supportedEventTypes: ["WEDDING"],
  supportedLanguages: ["KH", "BOTH"],
};

async function establishUserSession(page, { userId = 7, lang = "en", theme = "light" } = {}) {
  await page.addInitScript(({ token, userId, lang, theme }) => {
    const authEnvelope = JSON.stringify({
      accessToken: token,
      tokenType: "Bearer",
      expiresAt: "2100-01-01T00:00:00Z",
      user: { id: userId, fullName: "Audit Host", email: "host@example.test", role: "HOST" },
    });
    window.sessionStorage.setItem("koupreng.auth", authEnvelope);
    window.localStorage.setItem("koupreng.auth", authEnvelope);
    window.localStorage.setItem("koupreng.lang", lang);
    window.localStorage.setItem("theme", theme);
    window.localStorage.setItem("koupreng.colorMode", theme);
  }, { token: TEST_TOKEN, userId, lang, theme });
}

function setupMockApis(page) {
  return page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();

    if (path.includes("/templates/recommendations")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            { template: mockTemplate, styleMatch: true },
            { template: mockCelestial, styleMatch: false },
          ],
        }),
      });
    }

    if (path === "/api/v1/templates" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [mockTemplate, mockCelestial],
        }),
      });
    }

    if (path.includes("/subscriptions/current")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: null }),
      });
    }

    if (path.includes("/template-access")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { hasAccess: true } }),
      });
    }

    if (path === "/api/v1/invitations" && method === "POST") {
      const body = route.request().postDataJSON();
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            id: 888,
            title: body?.title || "Created Event",
            eventType: body?.eventType || "WEDDING",
            visibility: "PRIVATE",
            clientRequestId: body?.clientRequestId,
          },
        }),
      });
    }

    if (path.includes("/cover") && method === "POST") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { id: 1, fileUrl: "https://example.com/uploaded-cover.jpg" },
        }),
      });
    }

    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: {} }),
    });
  });
}

async function fillWeddingEssentials(page, { title, groom, bride }) {
  await page.locator("#event-title").fill(title);
  await page.locator("#event-groomName").fill(groom);
  await page.locator("#event-brideName").fill(bride);
  await page.locator("#event-photo-input").setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: await readFile(new URL("./support/fixtures/ticket-qr.png", import.meta.url)),
  });
}

test.describe("Phase 11.1 Event Creation & Onboarding Wizard E2E", () => {
  test("canonical /app/events/new exposes all five steps and marks the current step", async ({ page }) => {
    await establishUserSession(page);
    await setupMockApis(page);

    await page.goto("/app/events/new");
    await expect(page).toHaveURL(/\/app\/events\/new/);

    await expect(page.getByRole("heading", { name: "Create an event", exact: true })).toBeVisible();
    const steps = page.getByRole("navigation", { name: "Event creation steps" });
    await expect(steps.getByRole("button")).toHaveCount(5);
    await expect(steps.getByRole("button", { name: /Event Type/ })).toHaveAttribute("aria-current", "step");
    for (const name of [/Event Essentials/, /Schedule & Venue/, /Choose Design/, /Review & Create/]) {
      await expect(steps.getByRole("button", { name })).toBeVisible();
    }
    await expect(page.getByText("Step 1 of 5", { exact: true })).toBeVisible();

    // 6 Event types
    const eventTypes = ["Wedding", "Engagement", "Birthday", "Anniversary", "Corporate", "Other"];
    for (const name of eventTypes) {
      await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    }
  });

  test("end-to-end wedding creation with photo upload and private acknowledgment", async ({ page }) => {
    await establishUserSession(page);
    await setupMockApis(page);

    await page.goto("/app/events/new");

    const next = page.getByRole("button", { name: "Next", exact: true });
    await next.click();
    await fillWeddingEssentials(page, { title: "Kosal & Bopha Wedding", groom: "Kosal", bride: "Bopha" });
    await expect(page.locator(".event-photo-preview-card")).toBeVisible();
    await next.click();
    await page.locator("#event-eventDate").fill("2026-12-18");
    await page.locator("#event-eventTime").fill("17:00");
    await page.locator("#event-venueName").fill("Grand Ballroom");
    await page.locator("#event-venueAddress").fill("123 Preah Norodom Blvd");

    await next.click();
    await page.getByRole("button", { name: /^(?:Select|Selected) Event Essential$/ }).click();
    await next.click();

    // Review card verification
    await expect(page.getByRole("heading", { name: "Kosal & Bopha Wedding" })).toBeVisible();
    await expect(page.getByText("Kosal & Bopha", { exact: true })).toBeVisible();
    await expect(page.getByText("Grand Ballroom")).toBeVisible();

    // Create event
    await page.getByRole("button", { name: "Create event", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/events\/888\/invitation/);
  });

  test("draft save requires only title and skips photo requirement", async ({ page }) => {
    await establishUserSession(page);
    await setupMockApis(page);

    await page.goto("/app/events/new");

    // Go to details and fill only title
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.locator("#event-title").fill("Quick Draft Event");

    // Save draft
    await page.getByRole("button", { name: /Save draft/i }).first().click();

    // Navigates to event overview
    await expect(page).toHaveURL(/\/app\/events\/888/);
  });

  test("template intent query parameter pre-selects design and sets compatible type", async ({ page }) => {
    await establishUserSession(page);
    await setupMockApis(page);

    await page.goto("/app/events/new?template=khmer-celestial");

    await expect(page.getByRole("button", { name: "Wedding", exact: true })).toHaveAttribute("aria-pressed", "true");
    const next = page.getByRole("button", { name: "Next", exact: true });
    await next.click();
    await fillWeddingEssentials(page, { title: "Dara & Chenda", groom: "Dara", bride: "Chenda" });
    await next.click();
    await page.locator("#event-eventDate").fill("2026-12-18");
    await page.locator("#event-eventTime").fill("17:00");
    await page.locator("#event-venueName").fill("Grand Ballroom");
    await next.click();

    // Template should be selected
    const selectedBtn = page.getByRole("button", { name: /^(?:Select|Selected) Khmer Celestial$/ });
    await expect(selectedBtn).toBeVisible();
    await expect(selectedBtn).toHaveAttribute("aria-pressed", "true");
  });

  test("handles partial create with cover upload retry gracefully without duplicating event", async ({ page }) => {
    await establishUserSession(page);

    let createCallCount = 0;
    let uploadCallCount = 0;

    await page.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      const method = route.request().method();

      if (path.includes("/templates/recommendations")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: [{ template: mockTemplate, styleMatch: true }] }),
        });
      }

      if (path === "/api/v1/invitations" && method === "POST") {
        createCallCount++;
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            data: { id: 777, title: "Retry Flow Event", visibility: "PRIVATE" },
          }),
        });
      }

      if (path.includes("/cover") && method === "POST") {
        uploadCallCount++;
        if (uploadCallCount === 1) {
          return route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ message: "S3 Storage Temporarily Unavailable" }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { id: 2, fileUrl: "https://example.com/cover-ok.jpg" } }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: {} }),
      });
    });

    await page.goto("/app/events/new");
    const next = page.getByRole("button", { name: "Next", exact: true });
    await next.click();
    await fillWeddingEssentials(page, { title: "Retry Flow Event", groom: "Dara", bride: "Chenda" });
    await next.click();
    await page.locator("#event-eventDate").fill("2026-12-25");
    await page.locator("#event-eventTime").fill("18:00");
    await page.locator("#event-venueName").fill("Hotel Cambodiana");

    await next.click();
    await page.getByRole("button", { name: /^(?:Select|Selected) Event Essential$/ }).click();
    await next.click();

    // First submit attempt fails at photo upload
    await page.getByRole("button", { name: "Create event", exact: true }).click();

    // Expect retry banner
    await expect(page.getByRole("button", { name: "Retry photo upload" })).toBeVisible();
    expect(createCallCount).toBe(1);
    expect(uploadCallCount).toBe(1);

    // Click retry photo upload
    await page.getByRole("button", { name: "Retry photo upload" }).click();

    await expect(page).toHaveURL(/\/app\/events\/777\/invitation/);

    // Event creation must NOT have been called twice!
    expect(createCallCount).toBe(1);
    expect(uploadCallCount).toBe(2);
  });

  test("renders authentic Khmer typography and localized UI", async ({ page }) => {
    await establishUserSession(page, { lang: "km" });
    await setupMockApis(page);

    await page.goto("/app/events/new");

    // Khmer heading
    await expect(page.getByRole("heading", { name: "បង្កើតកម្មវិធី", exact: true })).toBeVisible();

    // Khmer step labels
    await expect(page.getByRole("navigation", { name: "ជំហានបង្កើតកម្មវិធី" }).getByRole("button", { name: /ប្រភេទកម្មវិធី/ })).toHaveAttribute("aria-current", "step");
    await expect(page.getByRole("button", { name: "អាពាហ៍ពិពាហ៍", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "ខួបកំណើត", exact: true })).toBeVisible();
  });
});
