import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import process from 'node:process';

test.skip(!process.env.V61_LIVE_BASE_URL, 'Requires the isolated V6.1 HTTP and MySQL test stack');

async function apiData(response, status = 200) {
  const body = await response.json();
  expect(response.status(), `${new URL(response.url()).pathname} ${body.code || ''}`).toBe(status);
  return body.data;
}

test('published Welcome QR renders the verified seat, saved program, menu and approved memories', async ({
  page, request,
}, testInfo) => {
  const id = randomUUID().slice(0, 8);
  const email = `welcome-${id}@example.test`;
  const password = `Qa@${randomUUID()}!`;
  const register = await request.post('/api/v1/auth/register', {
    data: { fullName: 'Welcome QA Owner', email, password },
  });
  expect(register.ok()).toBeTruthy();
  const { accessToken } = await register.json();
  const headers = { Authorization: `Bearer ${accessToken}` };
  const catalog = await apiData(await request.get('/api/v1/templates'));
  const template = catalog.find(({ code }) => code === 'khmer-floral-gold');
  const event = await apiData(await request.post('/api/v1/invitations', {
    headers,
    data: {
      templateId: template.id, title: `Welcome QA ${id}`, eventType: 'WEDDING',
      eventDate: '2028-11-18', eventTime: '17:00', groomName: 'Dara', brideName: 'Sokha',
      venueName: 'Garden Pavilion', venueAddress: 'Phnom Penh', languageMode: 'EN', visibility: 'PUBLIC',
      contentJson: JSON.stringify({
        schedule: [{ id: 'ceremony', title: 'Welcome Procession', time: '17:30' }],
        eventMenuV1: { enabled: true, items: [
          { id: 'amok', nameEn: 'Fish Amok', nameKm: 'អាម៉ុក', iconKey: 'fish-amok' },
          { id: 'draft', nameEn: 'Unpublished dish', enabled: false },
        ] },
      }),
    },
  }), 201);
  const ownerUrl = `/api/v1/invitations/${event.id}`;
  const guest = await apiData(await request.post(`${ownerUrl}/guests`, {
    headers, data: { guestName: 'សុខា មាស', seatCount: 1, phone: '012778844' },
  }), 201);
  const table = await apiData(await request.post(`${ownerUrl}/seating/tables`, {
    headers, data: { tableName: 'Lotus 01', tableLabel: 'VIP 1', capacity: 8 },
  }));
  await apiData(await request.post(`${ownerUrl}/seating/assignments`, {
    headers, data: { guestId: guest.id, tableId: table.id, seatLabel: 'A1', seatCount: 1 },
  }));
  await apiData(await request.patch(`${ownerUrl}/publish`, { headers }));
  const [invitationQr, guestQr, welcome] = await Promise.all([
    request.get(`${ownerUrl}/qr`, { headers }).then(apiData),
    request.get(`${ownerUrl}/guests/${guest.id}/qr`, { headers }).then(apiData),
    request.get(`${ownerUrl}/welcome-qr`, { headers }).then(apiData),
  ]);
  expect(invitationQr.tokenType).toBe('INVITATION');
  expect(guestQr.tokenType).toBe('GUEST');
  expect(invitationQr.invitationUrl).not.toBe(guestQr.invitationUrl);
  expect(welcome.tokenType).toBe('WELCOME_ENTRANCE');

  const welcomeUrl = new URL(welcome.welcomeUrl);
  expect(welcomeUrl.pathname).toBe(`/welcome/${event.slug}`);
  const publicApi = `/api/v1/public/welcome/${event.slug}`;
  const token = welcomeUrl.searchParams.get('w');
  const png = await readFile(new URL('./support/fixtures/ticket-qr.png', import.meta.url));
  const cover = await apiData(await request.post(`${ownerUrl}/media/cover`, {
    headers, multipart: { file: { name: 'portrait-fixture.png', mimeType: 'image/png', buffer: png } },
  }), 201);
  const guestTicket = await apiData(await request.get(`/api/v1/public/invitations/${event.slug}/ticket`, {
    params: { token: guest.inviteToken },
  }));
  expect(guestTicket.guestName).toBe('សុខា មាស');
  expect(guestTicket.appearance.coverUrl).toBe(cover.fileUrl);
  expect(guestTicket.seatNumber).toBe('A1');
  const memories = await apiData(await request.post(`${ownerUrl}/memories`, {
    headers,
    multipart: { files: { name: 'fixture.png', mimeType: 'image/png', buffer: png }, caption: 'Ceremony arrival' },
  }), 201);
  const memory = memories[0];
  await apiData(await request.patch(`${ownerUrl}/memories/${memory.id}/moderate`, {
    headers, data: { status: 'APPROVED' },
  }));

  await page.goto(welcomeUrl.pathname + welcomeUrl.search);
  await expect(page.getByRole('heading', { name: 'Dara & Sokha', exact: true })).toBeVisible();
  const name = page.getByLabel('Full guest name');
  const proof = page.getByLabel('Phone last 4 digits or invitation code');
  await name.fill('សុខា មាស');
  await proof.fill('0000');
  await page.getByRole('button', { name: 'Find Table' }).click();
  await expect(page.getByText(/could not verify these details/)).toBeVisible();
  await proof.fill('8844');
  await page.getByRole('button', { name: 'Find Table' }).click();
  await expect(page.getByText('VIP 1 · A1')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Reception floor plan' })).toBeVisible();
  await expect(page.getByText('Fish Amok')).toBeVisible();
  await expect(page.getByText('Unpublished dish')).toHaveCount(0);
  await expect(page.getByText('Welcome Procession')).toBeVisible();
  const memoryCard = page.getByRole('button', { name: 'Ceremony arrival' });
  await expect(memoryCard).toBeVisible();
  await memoryCard.scrollIntoViewIfNeeded();
  await expect.poll(() => memoryCard.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  const a11y = await new AxeBuilder({ page }).include('.seat-search-form').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(a11y.violations.map(({ id }) => id)).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('welcome.png'), fullPage: true });

  await page.getByRole('button', { name: 'ខ្មែរ', exact: true }).click();
  await expect(page.getByText('អាម៉ុក', { exact: true })).toBeVisible();
  await apiData(await request.post(`${ownerUrl}/welcome-qr/regenerate`, { headers }));
  const expired = await request.get(publicApi, { params: { w: token } });
  expect(expired.status()).toBe(403);

  // Verify the public portal consumes the live backend's scoped metadata and uploads.
  const passesUrl = `${ownerUrl}/memories/photographer-passes`;
  const pass = await apiData(await request.post(passesUrl, {
    headers, data: { label: 'Welcome QA photographer' },
  }), 201);
  const portalUrl = new URL(pass.portalUrl);
  expect(portalUrl.pathname).toBe(`/photographer/${event.slug}`);
  await page.goto(portalUrl.pathname + portalUrl.search);
  await expect(page.getByRole('heading', { name: event.title, exact: true })).toBeVisible();
  await expect(page.getByText(pass.label, { exact: true })).toBeVisible();
  await page.getByLabel('Caption (optional)').fill('Photographer fixture upload');
  const upload = page.getByLabel('Upload Event Photos (up to 10/batch)');
  await upload.setInputFiles({ name: 'photographer-fixture.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('status').filter({ hasText: 'Uploaded 1 photo successfully.' })).toBeVisible();

  await apiData(await request.delete(`${passesUrl}/${pass.id}`, { headers }));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Photographer Link Unavailable', exact: true })).toBeVisible();
  await expect(upload).toHaveCount(0);
});
