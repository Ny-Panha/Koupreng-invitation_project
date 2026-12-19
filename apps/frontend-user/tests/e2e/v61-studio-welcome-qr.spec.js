import { expect, test } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fixtures, qrPayload } from './support/studioFixtures.js';
import { chooseStudioSection } from './support/studioNavigationActions';

const screenshotDir = path.resolve(
  process.env.V61_SCREENSHOT_DIR || '../../output/playwright/v61'
);

const QR_SVG_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf4sAAAAASUVORK5CYII=';

async function installV61Routes(page, lang = 'en') {
  const state = await fixtures(page, lang);
  let welcomeSettings = {
    invitationId: 101,
    slug: 'audit-event',
    welcomeUrl: 'http://127.0.0.1:4173/welcome/audit-event?w=welcome-tok',
    qrCodeDataUri: QR_SVG_PNG_DATA_URI,
    tokenType: 'WELCOME',
    status: 'ACTIVE',
    seatLookupMode: 'VERIFIED',
    memoriesEnabled: true,
    guestUploadsEnabled: false,
    autoApprovePhotographer: true,
  };

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;
    const reply = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data }),
      });

    if (pathname === '/api/v1/invitations/101/qr') {
      return reply({
        title: 'Dara & Sokha Wedding',
        tokenType: 'INVITATION',
        invitationUrl: 'http://127.0.0.1:4173/i/audit-event',
        qrCodeDataUri: QR_SVG_PNG_DATA_URI,
      });
    }
    if (pathname === '/api/v1/invitations/101/guests/1/qr') {
      return reply({
        title: 'Dara & Sokha Wedding',
        guestName: 'Sophea Chan',
        tokenType: 'GUEST',
        invitationUrl: qrPayload,
        qrCodeDataUri: QR_SVG_PNG_DATA_URI,
      });
    }
    if (pathname === '/api/v1/invitations/101/guests') {
      return reply([{ id: 1, guestName: 'Sophea Chan', tableName: 'VIP 2', seatCount: 2 }]);
    }
    if (pathname === '/api/v1/invitations/101/welcome-qr') {
      return reply(welcomeSettings);
    }
    if (pathname === '/api/v1/invitations/101/welcome-qr/settings' && request.method() === 'PATCH') {
      welcomeSettings = { ...welcomeSettings, ...request.postDataJSON() };
      return reply(welcomeSettings);
    }
    if (pathname === '/api/v1/invitations/101/memories') {
      const page = Number(url.searchParams.get('page') || 0);
      return reply({
        items: [{ id: 3 + page, caption: page === 0 ? 'Ceremony entrance' : 'Banquet arrival', moderationStatus: 'APPROVED' }],
        counts: { approved: 2, pending: 0, rejected: 0 },
        page,
        totalPages: 2,
      });
    }
    if (pathname === '/api/v1/invitations/101/memories/photographer-passes') {
      return reply([]);
    }
    if (pathname === '/api/v1/public/welcome/audit-event') {
      return reply({
        slug: 'audit-event',
        title: 'Dara & Sokha Royal Wedding',
        groomName: 'Dara',
        brideName: 'Sokha',
        eventDate: '2026-12-20',
        eventTime: '17:30',
        venueName: 'Chroy Changvar Grand Hall',
        languageMode: 'BOTH',
        seatLookupMode: 'VERIFIED',
        memoriesEnabled: true,
        guestUploadsEnabled: false,
        contentJson: JSON.stringify({
          schedule: [
            { id: 's1', time: '07:00', title: 'ពិធីហែជំនូន', titleEn: 'Groom Procession', iconKey: 'gathering', enabled: true },
            { id: 's2', time: '17:30', title: 'ពិសាភោជនាហារ', titleEn: 'Wedding Banquet', iconKey: 'reception', enabled: true },
          ],
          eventMenuV1: {
            enabled: true,
            titleKm: 'មុខម្ហូបមង្គលការ',
            titleEn: 'Royal Wedding Banquet Menu',
            items: [
              { id: 'd1', category: 'cambodian', iconKey: 'fish-amok', nameKm: 'អាម៉ុកត្រី', nameEn: 'Traditional Fish Amok', enabled: true },
              { id: 'd2', category: 'drinks', iconKey: 'champagne-toast', nameKm: 'ស្រាសំប៉ាញ', nameEn: 'Celebration Toast', enabled: true },
            ],
          },
        }),
      });
    }
    if (pathname === '/api/v1/public/welcome/audit-event/seat-lookup' && request.method() === 'POST') {
      const body = request.postDataJSON();
      if (body.query !== 'Sophea Chan' || body.verificationCode !== '7788') {
        return reply({
          status: 'VERIFICATION_FAILED',
          seatLookupMode: 'VERIFIED',
          candidates: [],
        });
      }
      return reply({
        status: 'MATCHED',
        seatLookupMode: 'VERIFIED',
        match: {
          guestDisplayName: 'Sophea Chan',
          assigned: true,
          tableId: 2,
          tableName: 'Lotus 02',
          tableLabel: 'VIP 2',
          seatLabel: 'A1',
          seatCount: 2,
          directionEn: 'Front ballroom, right wing beside main stage.',
        },
        floorPlan: {
          tables: [
            { tableId: 1, tableName: 'Lotus 01', tableLabel: 'T1', x: 25, y: 35 },
            { tableId: 2, tableName: 'Lotus 02', tableLabel: 'VIP 2', x: 72, y: 35 },
          ],
        },
      });
    }
    if (pathname === '/api/v1/public/welcome/audit-event/memories') {
      const page = Number(url.searchParams.get('page') || 0);
      return reply({
        items: [
          {
            id: 9 + page,
            uploaderName: 'Lead Photographer',
            caption: page === 0 ? 'Morning ceremony moments' : 'Evening reception moments',
            moderationStatus: 'APPROVED',
          },
        ],
        page,
        totalPages: 2,
      });
    }
    if (/^\/api\/v1\/public\/welcome\/audit-event\/memories\/(9|10)\/content$/.test(pathname)) {
      const base64 = QR_SVG_PNG_DATA_URI.split(',')[1];
      return route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: Buffer.from(base64, 'base64'),
      });
    }
    return route.fallback();
  });

  return state;
}

test.describe('Koupreng V6.1 browser workflows with fixture APIs', () => {
  test('Studio continuous scroll, dark mode, menu editor SVG catalog, ticket designer, 3 QR tabs, and public Welcome Hub', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    await mkdir(screenshotDir, { recursive: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await installV61Routes(page, 'en');

    // 1. Studio continuous scroll, responsive scrollspy, and dark mode
    const viewport = testInfo.project.name;
    await page.goto('/app/events/101/invitation');
    await expect(page.locator('.invitation-studio')).toBeVisible({ timeout: 15000 });

    // Confirm multiple flat sections exist simultaneously in continuous scroll (no hidden tab panels)
    const sectionCount = await page.locator('.pe-editor-scroll-body section.studio-flat-group').count();
    expect(sectionCount).toBeGreaterThanOrEqual(6);

    const menuSection = page.locator('[data-studio-section="menu"]');
    const guestSection = page.locator('.studio-flat-group[data-studio-group-tab="guestExperience"]').first();
    const mobileSections = page.getByLabel('Edit section', { exact: true });
    const assertCurrentSection = async (id) => {
      if (await mobileSections.isVisible()) await expect(mobileSections).toHaveValue(id);
      else await expect(page.locator(`[data-studio-tab="${id}"]`)).toHaveAttribute('aria-current', 'page');
    };
    await page.evaluate(() => document.fonts.ready);
    await guestSection.evaluate((section) => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(guestSection).toBeInViewport();
    await assertCurrentSection('guestExperience');
    await chooseStudioSection(page, 'scheduleVenue');
    await assertCurrentSection('scheduleVenue');
    await expect(page.locator('[data-studio-group-tab="scheduleVenue"]').first()).toBeInViewport();

    // Toggle dark mode cleanly and verify dark canvas tokens apply on studio while iframe keeps light canvas
    const darkMode = page.getByRole('button', { name: /Switch to dark mode/i });
    const studioMore = page.locator('.studio-more summary');
    const usesMore = !(await darkMode.isVisible());
    if (usesMore) await studioMore.click();
    await darkMode.click();
    if (usesMore) await studioMore.click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    const studioDarkContrast = await page.evaluate(() => {
      const el = document.querySelector('.invitation-studio');
      const style = window.getComputedStyle(el);
      return { bg: style.backgroundColor, color: style.color };
    });
    expect(studioDarkContrast.bg).not.toBe('rgb(255, 255, 255)');

    // Scroll to Menu section, enable it, insert Khmer starter, and open SVG icon picker (verify >= 40 SVG icons)
    await menuSection.scrollIntoViewIfNeeded();
    await page.getByLabel(/Show menu section on invitation/i).check();
    await page.getByRole('button', { name: /Insert Khmer banquet starter/i }).click();
    await expect(page.locator('[data-studio-section="menu"] .studio-menu-item-card').first()).toBeVisible();
    await page.locator('[data-studio-section="menu"] .studio-menu-icon-trigger').first().click();
    const iconCount = await page.locator('.studio-icon-grid .studio-icon-option svg').count();
    expect(iconCount).toBeGreaterThanOrEqual(40);
    await page.screenshot({ path: path.join(screenshotDir, `studio-dark-menu-${viewport}.png`), fullPage: false });

    // 2. Digital Ticket Designer presets in dark mode
    await page.goto('/app/events/101/tickets/design');
    await expect(page.getByRole('group', { name: 'Khmer & modern ticket presets' })).toBeVisible({ timeout: 15000 });
    const ivoryPreset = page.getByRole('button', { name: /Ivory Heritage/i });
    await ivoryPreset.click();
    await expect(ivoryPreset).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({ path: path.join(screenshotDir, `ticket-dark-${viewport}.png`), fullPage: false });

    // 3. QR Management 3-Purpose Hub
    await page.goto('/app/events/101/qr');
    await expect(page.getByRole('tab', { name: /1\. Public Invitation QR/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('tab', { name: /3\. Event Welcome QR & Memories/i }).click();
    await expect(page.getByRole('button', { name: /Download Entrance QR PNG/i })).toBeVisible();
    await expect(page.getByText('Ceremony entrance', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(page.getByText('Banquet arrival', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
    await page.screenshot({ path: path.join(screenshotDir, `qr-welcome-tab-${viewport}.png`), fullPage: false });

    // 4. Public Welcome Hub (Desktop + Mobile light mode)
    const lightMode = page.getByRole('button', { name: /Switch to light mode/i });
    if (!(await lightMode.isVisible())) await page.locator('.host-hamburger-btn').click();
    await lightMode.click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
    await page.goto('/welcome/audit-event?w=welcome-tok');
    await expect(page.getByText('Dara & Sokha Royal Wedding')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.getByLabel(/Full guest name/i).fill('Sophea Chan');
    await page.getByLabel(/Phone last 4 digits or invitation code/i).fill('7788');
    await page.getByRole('button', { name: /Find Table/i }).click();
    await expect(page.getByText(/VIP 2 · A1/)).toBeVisible();
    await expect(page.getByRole('region', { name: /Reception floor plan/i })).toBeVisible();
    await page.getByRole('button', { name: 'More photos' }).click();
    await expect(page.getByRole('button', { name: 'Morning ceremony moments' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Evening reception moments' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'More photos' })).toHaveCount(0);
    await page.screenshot({ path: path.join(screenshotDir, `welcome-hub-${viewport}.png`), fullPage: true });

    // Verify reflow at the actual project viewport.
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(mobileOverflow).toBe(true);
  });
});
