import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
  },
});

const CODE = "housewarming-golden-residence";
const DEMO_DESIGN = {
  presetId: "GOLDEN_RESIDENCE",
  theme: "GOLDEN_RESIDENCE",
  openingStyle: "golden-residence-door",
  gateStyle: "golden-residence-door",
  primaryColor: "#D4AF37",
  secondaryColor: "#F7F1E3",
  backgroundColor: "#12382C",
};
const ENABLED_SECTIONS = {
  hero: true,
  invitation: true,
  hosts: true,
  countdown: true,
  schedule: true,
  gallery: true,
  map: true,
  rsvp: true,
  wishes: true,
  gift: true,
  closing: true,
  music: true,
};
const CATALOG_ITEM = {
  id: 95,
  code: CODE,
  slug: CODE,
  name: "វិមានមាសឡើងផ្ទះថ្មី / Golden Residence",
  status: "ACTIVE",
  category: "LUXURY",
  premium: false,
  price: 0,
  currency: "USD",
  supportedEventTypes: ["HOUSEWARMING"],
  supportedLanguages: ["KH", "EN", "BOTH"],
  thumbnailUrl: "/templates/golden-residence/cover-preview.webp",
  description: JSON.stringify({ ...DEMO_DESIGN, enabledSections: ENABLED_SECTIONS }),
};

const json = (route, data, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify({ data }),
  });

async function installHousewarmingFixtures(page, { wishes = [] } = {}) {
  const rsvpRequests = [];
  const hostedContent = {
    title: "ពិធីសិរីមង្គលឡើងផ្ទះថ្មីរបស់ ពិសិដ្ឋ និង ម៉ាលី",
    hostName: "លោក សុខ ពិសិដ្ឋ",
    partnerName: "លោកស្រី ចាន់ ម៉ាលី",
    venueName: "ភូមិគ្រឹះ Golden Residence (បុរីប៉េងហួត បឹងស្នោ)",
    venueAddress: "ផ្ទះលេខ ២៨ ផ្លូវមរកត សង្កាត់និរោធ ខណ្ឌច្បារអំពៅ រាជធានីភ្នំពេញ",
    messageText: "សូមគោរពអញ្ជើញចូលរួមក្នុងពិធីឡើងផ្ទះថ្មី",
    design: DEMO_DESIGN,
    enabledSections: ENABLED_SECTIONS,
  };

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;

    if (path === "/api/v1/templates") return json(route, [CATALOG_ITEM]);
    if (path === `/api/v1/templates/${CODE}` || path === `/api/v1/templates/slug/${CODE}`) {
      return json(route, CATALOG_ITEM);
    }
    if (path.startsWith("/api/v1/templates/")) {
      const targetSlug = path.split("/").pop();
      return json(route, {
        id: 101,
        code: targetSlug,
        slug: targetSlug,
        name: targetSlug,
        status: "ACTIVE",
        supportedEventTypes: ["WEDDING", "BIRTHDAY", "HOUSEWARMING"],
        supportedLanguages: ["KH", "EN", "BOTH"],
      });
    }

    if (path === "/api/v1/public/invitations/golden-residence-live") {
      return json(route, {
        id: 505,
        slug: "golden-residence-live",
        status: "PUBLISHED",
        templateId: 95,
        templateCode: CODE,
        eventType: "HOUSEWARMING",
        visibility: "PUBLIC",
        languageMode: "KH",
        title: hostedContent.title,
        hostName: hostedContent.hostName,
        partnerName: hostedContent.partnerName,
        eventDate: "2027-01-24",
        eventTime: "08:30",
        venueName: hostedContent.venueName,
        venueAddress: hostedContent.venueAddress,
        enabledSections: JSON.stringify(ENABLED_SECTIONS),
        contentJson: JSON.stringify(hostedContent),
        designJson: JSON.stringify(DEMO_DESIGN),
        guest: url.searchParams.get("token")
          ? { guestName: "លោក រ៉ាន់ ណារ៉ាត់", seatCount: 2 }
          : null,
      });
    }

    if (path.endsWith("/golden-residence-live/guest-view")) {
      return json(route, {
        guestName: "លោក រ៉ាន់ ណារ៉ាត់",
        rsvpStatus: "PENDING",
        seatCount: 2,
      });
    }

    if (path.endsWith("/golden-residence-live/wishes")) {
      return json(route, wishes);
    }

    if (path.includes("/golden-residence-live") && path.endsWith("/rsvp") && req.method() === "POST") {
      const body = req.postDataJSON();
      rsvpRequests.push(body);
      return json(route, {
        id: 701,
        guestName: body.guestName || "លោក រ៉ាន់ ណារ៉ាត់",
        responseStatus: body.responseStatus,
        attendeeCount: body.attendeeCount,
        message: body.message,
        wishPublicConsent: body.wishPublicConsent,
      }, 201);
    }

    if (path.endsWith("/media")) return json(route, {});
    return json(route, []);
  });

  return { rsvpRequests };
}

for (const viewport of [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  test(`Golden Residence full journey & layout fit (${viewport.name} ${viewport.width}px)`, async ({ page }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installHousewarmingFixtures(page);

    await page.goto(`/templates/${CODE}`);

    // Opening cover is visible and closed initially
    const opening = page.getByTestId("golden-residence-opening");
    await expect(opening).toBeVisible({ timeout: 15000 });
    await expect(opening).toHaveAttribute("data-opening-stage", "idle");
    await expect(page.getByTestId("gr-3d-canvas")).toHaveAttribute("data-textures-ready", "true", { timeout: 15000 });

    // Open invitation
    await page.getByTestId("golden-residence-open-btn").click();
    await expect(opening).toHaveCount(0);

    // All 11 sections + V2 architectural scene elements are present
    for (const key of [
      "hero",
      "invitation",
      "hosts",
      "countdown",
      "schedule",
      "gallery",
      "map",
      "rsvp",
      "wishes",
      "gift",
      "closing",
    ]) {
      await expect(page.locator(`[data-section-key="${key}"]`)).toBeVisible();
    }
    await expect(page.getByTestId("gr-golden-clock")).toBeVisible();
    await expect(page.getByTestId("gr-virtual-house-tour")).toBeVisible();
    await expect(page.getByTestId("gr-dining-place-card")).toBeVisible();

    // Test Virtual House Tour category tab filter
    await page.getByRole("tab", { name: "បន្ទប់ទទួលភ្ញៀវ" }).click();
    await expect(page.locator('[data-section-key="gallery"] .gr-masonry-item').first()).toBeVisible();
    await page.getByRole("tab", { name: "គ្រប់ទិដ្ឋភាព" }).click();

    // Zero horizontal overflow
    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noOverflow).toBe(true);

    // Test Lightbox on gallery image click
    await page.locator('[data-section-key="gallery"] .gr-masonry-item').first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.locator(".gr-lightbox-counter")).toContainText("2 /");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // Test language switch to EN and back
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(page.locator(".gr-hero-title")).toContainText("Housewarming");
    await page.getByRole("button", { name: "ប្តូរជាភាសាខ្មែរ" }).click();

    // Test Replay Opening button
    await page.getByTestId("golden-residence-replay-btn").click();
    await expect(page.getByTestId("golden-residence-opening")).toBeVisible();

    expect(errors).toEqual([]);
  });
}

test("Golden Residence 3D key unlock timeline, WebGL particles & hosted RSVP with public wish consent", async ({ page }) => {
  test.setTimeout(90000);
  const { rsvpRequests } = await installHousewarmingFixtures(page, {
    wishes: [
      {
        rsvpId: 11,
        guestName: "អ្នកស្រី សុភី",
        message: "សូមជូនពរគេហដ្ឋានថ្មីពេញដោយសុភមង្គល!",
        wishPublicConsent: true,
        wishApproved: true,
      },
    ],
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/i/golden-residence-live?token=guest-token");

  const opening = page.getByTestId("golden-residence-opening");
  await expect(opening).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("golden-residence-guest-name")).toContainText("លោក រ៉ាន់ ណារ៉ាត់");
  await expect(opening).toHaveAttribute("data-doors-open", "false");

  // Verify real Three.js WebGL canvas renders & actively animates in idle
  const webglCanvas = page.locator('[data-testid="gr-3d-canvas"] canvas');
  await expect(webglCanvas).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("gr-3d-canvas")).toHaveAttribute("data-textures-ready", "true", { timeout: 20000 });
  await page.waitForTimeout(300);
  const frameA = await webglCanvas.screenshot();
  await page.waitForTimeout(450);
  const frameB = await webglCanvas.screenshot();
  expect(frameA.equals(frameB)).toBe(false);

  // Track every 3D opening stage transition deterministically without polling races
  await page.evaluate(() => {
    const el = document.querySelector('[data-testid="golden-residence-opening"]');
    window.__grHistory = [
      { stage: el?.getAttribute("data-opening-stage"), doorsOpen: el?.getAttribute("data-doors-open") },
    ];
    const observer = new MutationObserver(() => {
      const target = document.querySelector('[data-testid="golden-residence-opening"]');
      if (!target) return;
      const entry = {
        stage: target.getAttribute("data-opening-stage"),
        doorsOpen: target.getAttribute("data-doors-open"),
      };
      const prev = window.__grHistory[window.__grHistory.length - 1];
      if (!prev || prev.stage !== entry.stage || prev.doorsOpen !== entry.doorsOpen) {
        window.__grHistory.push(entry);
      }
    });
    if (el) observer.observe(el, { attributes: true, attributeFilter: ["data-opening-stage", "data-doors-open"] });
  });

  await page.getByTestId("golden-residence-open-btn").click();
  await expect(opening).toHaveCount(0, { timeout: 60000 });

  const history = await page.evaluate(() => window.__grHistory || []);
  const stages = history.map((h) => h.stage);
  for (const required of ["idle", "align", "insert", "turn", "withdraw", "doors"]) {
    expect(stages).toContain(required);
  }
  const preDoorEntries = history.filter((h) => ["idle", "settle", "align", "insert", "turn", "click", "withdraw"].includes(h.stage));
  expect(preDoorEntries.every((h) => h.doorsOpen === "false")).toBe(true);
  const doorEntries = history.filter((h) => ["doors", "push", "reveal"].includes(h.stage));
  expect(doorEntries.every((h) => h.doorsOpen === "true")).toBe(true);

  // Approved wish appears in Wishes wall
  await expect(page.locator('[data-section-key="wishes"]')).toContainText("សូមជូនពរគេហដ្ឋានថ្មីពេញដោយសុភមង្គល!");

  // Submit hosted RSVP with public wish consent
  const rsvpSection = page.locator('[data-section-key="rsvp"]');
  await rsvpSection.locator("textarea").fill("សូមអបអរសាទរផ្ទះថ្មី!");
  await rsvpSection.locator('input[type="checkbox"]').check();
  await rsvpSection.locator('button[type="submit"]').click();

  await expect.poll(() => rsvpRequests.length).toBe(1);
  expect(rsvpRequests[0].wishPublicConsent).toBe(true);
  expect(rsvpRequests[0].message).toBe("សូមអបអរសាទរផ្ទះថ្មី!");
  await expect(page.getByTestId("gr-rsvp-stamp")).toBeVisible();
});

test("Record full 3D idle & opening animation video evidence (desktop & mobile)", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(240000);
  const videoDir = `C:/Users/nhastar/.gemini/antigravity/brain/0f243f6a-b6ea-4263-961f-44dbb128aa52/scratch/golden-residence-3d-videos/${testInfo.project.name}`;
  const viewports = [
    { name: "desktop", width: 1440, height: 900, videoW: 960, videoH: 600 },
    { name: "mobile", width: 390, height: 844, videoW: 390, videoH: 844 },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      recordVideo: { dir: `${videoDir}/${vp.name}`, size: { width: vp.videoW, height: vp.videoH } },
    });
    const vpPage = await context.newPage();
    await installHousewarmingFixtures(vpPage);
    await vpPage.goto(`${baseURL || "http://127.0.0.1:4173"}/templates/${CODE}`);
    const opening = vpPage.getByTestId("golden-residence-opening");
    await expect(opening).toBeVisible({ timeout: 20000 });

    // Wait for WebGL canvas & all 3D textures to finish loading before recording timeline
    await expect(vpPage.getByTestId("gr-3d-canvas")).toHaveAttribute("data-textures-ready", "true", { timeout: 20000 });
    await expect(vpPage.locator('[data-testid="gr-3d-canvas"] canvas')).toBeVisible({ timeout: 15000 });

    // Capture 1.8s of continuous 3D S-curve golden particle idle loop
    await vpPage.waitForTimeout(1800);
    await vpPage.getByTestId("golden-residence-open-btn").click();
    await expect(opening).toHaveCount(0, { timeout: 90000 });
    await expect(vpPage.locator('[data-section-key="hero"]')).toBeVisible();

    // Scroll cleanly through redesigned Scenes 02-10 in video evidence + save full-page snapshot
    for (const sec of ["invitation", "hosts", "countdown", "schedule", "gallery", "map", "rsvp", "wishes", "gift", "closing"]) {
      await vpPage.locator(`[data-section-key="${sec}"]`).scrollIntoViewIfNeeded();
      await vpPage.waitForTimeout(260);
    }
    await vpPage.screenshot({ path: `${videoDir}/${vp.name}-full-scenes.png`, fullPage: true });
    await vpPage.waitForTimeout(400);

    const video = vpPage.video();
    await vpPage.close();
    await context.close();
    const videoPath = await video?.path();
    expect(videoPath).toBeTruthy();
  }
});

test("Existing Wedding & Birthday templates remain functional", async ({ page }) => {
  test.setTimeout(90000);
  await installHousewarmingFixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/templates/khmer-floral-gold");
  await expect(page.locator('[data-template-renderer="khmer-floral-gold"]').first()).toBeVisible({ timeout: 15000 });

  await page.goto("/templates/silk-heritage");
  await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 15000 });

  await page.goto("/templates/birthday/la-vie");
  await expect(page.locator("h1, h2, [data-template-renderer]").first()).toBeVisible({ timeout: 15000 });
});

test("Home and Templates catalog load cleanly without ESM circular import ReferenceError", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));

  await installHousewarmingFixtures(page);
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.goto("/");
  await expect(page.locator("h1").first()).toBeVisible();

  await page.goto("/templates");
  await expect(page.locator("h1").first()).toBeVisible();

  expect(errors).toEqual([]);
});
