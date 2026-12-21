import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '../../../../apps/frontend-user/node_modules/playwright/index.mjs';

const [userOrigin, adminOrigin, mode] = process.argv.slice(2);
for (const origin of [userOrigin, adminOrigin]) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/, 'Use disposable loopback origins');
}
const fixtures = await readFile(new URL('../../../../apps/backend/src/main/java/com/koupreng/backend/dev/DevSampleData.java', import.meta.url), 'utf8');
const credential = name => fixtures.match(new RegExp(name + '\\s*=\\s*"([^"]+)"'))?.[1];
const browser = await chromium.launch();
const results = [];

async function record(label, run) {
  try {
    await run();
    results.push({ label, status: 'PASS' });
    console.log('PASS', label);
  } catch (error) {
    results.push({ label, status: 'FAIL', reason: error.message.split('\n')[0] });
    console.log('FAIL', label, error.message.split('\n')[0]);
  }
}

async function signIn(page, origin, kind, account = { email: credential(kind + "_EMAIL"), password: credential(kind + "_PASSWORD") }) {
  await page.addInitScript(storageKey => localStorage.setItem(storageKey, 'en'), kind === 'USER' ? 'koupreng.lang' : 'koupreng.admin.lang');
  await page.goto(origin + '/login');
  await page.locator(kind === 'USER' ? 'input[autocomplete="username"]' : '#identifier').fill(account.email);
  await page.locator('input[type="password"]').first().fill(account.password).catch(() => { throw new Error('Password field unavailable'); });
  const login = page.waitForResponse(response => response.url().endsWith('/auth/login') && response.request().method() === 'POST');
  await page.locator('button[type="submit"]').first().click();
  const response = await login;
  assert.equal(response.status(), 200);
  await page.waitForURL(kind === 'USER' ? '**/app/events' : '**/dashboard');
  return (await response.json()).accessToken;
}

async function route(page, origin, path, content) {
  const response = await page.goto(origin + path);
  assert.equal(response.status(), 200);
  await page.locator(content).first().waitFor({ timeout: 12000 });
  assert.equal(new URL(page.url()).pathname, new URL(origin + path).pathname);
}

try {
  const user = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const admin = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  let userToken;
  let adminToken;
  let event;
  await record('User signs in against local MySQL', async () => {
    userToken = await signIn(user, userOrigin, 'USER');
    await user.locator('.event-spotlight h2').waitFor();
  });
  if (userToken) {
    if (mode !== 'baseline-preview') await record('Seeded User encounters the server’s event limit through the wizard', async () => {
      await route(user, userOrigin, '/app/events/new', '.event-create h1');
      await user.getByRole('button', { name: 'Birthday', exact: true }).click();
      await user.getByRole('button', { name: 'Next', exact: true }).click();
      await user.locator('[name="title"]').fill('V9 QA draft ' + Date.now());
      const created = user.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/invitations' && response.request().method() === 'POST');
      const [response] = await Promise.all([created, user.getByRole('button', { name: 'Save draft', exact: true }).click()]);
      assert.equal(response.status(), 403);
      const problem = await response.json();
      assert.equal(problem.code || problem.errorCode, 'PACKAGE_LIMIT_REACHED');
    });
    await record('User event workspace and command search', async () => {
      await route(user, userOrigin, '/app/events', '.events-page h1');
      const response = await user.request.get(userOrigin + '/api/v1/invitations/my', { headers: { Authorization: 'Bearer ' + userToken } });
      assert.equal(response.status(), 200);
      event = (await response.json()).data.find(item => !item.shared);
      assert.ok(event);
      await user.getByRole('button', { name: 'Find a page or event', exact: true }).click();
      await user.getByRole('combobox', { name: 'Find a page or event' }).fill(event.title);
      await user.getByRole('option', { name: event.title, exact: true }).click();
      await user.locator('.event-overview h1').waitFor();
    });
    if (event) {
      if (mode !== 'baseline-preview') await record('User adds a guest through the browser', async () => {
        await route(user, userOrigin, '/app/events/' + event.id + '/guests', 'h1');
        await user.getByRole('button', { name: 'Add guest', exact: true }).first().click();
        const dialog = user.getByRole('dialog', { name: 'Add guest' });
        const name = 'V9 QA guest ' + Date.now();
        await dialog.getByLabel('Guest name').fill(name);
        const saved = user.waitForResponse(response => new URL(response.url()).pathname.endsWith('/guests') && response.request().method() === 'POST');
        const [response] = await Promise.all([saved, dialog.locator('button[type="submit"]').first().click()]);
        assert.equal(response.status(), 201);
      });
      for (const [label, module, selector] of [
        ['Studio', 'invitation', '.studio-toolbar'],
        ['Guests', 'guests', 'h1'],
        ['RSVP', 'rsvp', 'h1'],
        ['Seating', 'seating', 'h1'],
        ['Gifts', 'gifts', 'h1'],
        ['Budget', 'budget', 'h1'],
      ]) {
        await record('User opens ' + label, () => route(user, userOrigin, '/app/events/' + event.id + '/' + module, selector));
      }
      await record('User mobile preview loads one trusted frame', async () => {
        await route(user, userOrigin, '/app/events/' + event.id + '/invitation', '.studio-toolbar');
        const previewFailures = [];
        const onResponse = response => {
          const path = new URL(response.url()).pathname;
          if (response.status() >= 400 && /\/templates\/|\/assets\//.test(path)) previewFailures.push(response.status() + ' ' + path);
        };
        user.on('response', onResponse);
        await user.locator('.studio-action--preview').click();
        await user.locator('.studio-preview-sheet iframe').waitFor({ timeout: 12000 });
        try {
          await user.waitForFunction(() => !document.querySelector('.studio-preview-recovery'), undefined, { timeout: 14000 });
        } catch {
          const frames = user.frames().slice(1).map(frame => frame.url() ? new URL(frame.url()).pathname : 'empty');
          throw new Error('Preview channel timeout for ' + frames.join(', ') + (previewFailures.length ? ' (' + previewFailures.join('; ') + ')' : ''));
        } finally {
          user.off('response', onResponse);
        }
        assert.equal(await user.locator('.studio-preview-sheet iframe').count(), 1);
        await user.keyboard.press('Escape');
        await user.locator('.studio-preview-sheet').waitFor({ state: 'hidden' });
      });
    }
    await record('User sees real activity and opens preferences', async () => {
      await route(user, userOrigin, '/app/notifications', '.notif-item');
      await user.getByRole('button', { name: 'Channels and device' }).click();
      assert.equal(new URL(user.url()).searchParams.get('view'), 'settings');
      await route(user, userOrigin, '/app/profile', '#workspace-preferences-title');
      await user.getByLabel('Motion', { exact: true }).selectOption('reduce');
      assert.equal(await user.locator('.dash-wrapper').getAttribute('data-workspace-motion'), 'reduce');
    });
    await record('User token is denied Admin data', async () => {
      const response = await user.request.get(userOrigin + '/api/v1/admin/users', { headers: { Authorization: 'Bearer ' + userToken } });
      assert.equal(response.status(), 403);
    });
  }
  if (mode !== 'baseline-preview') await record('New User creates and edits an event with a free template', async () => {
    const fresh = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const account = { email: 'v90-' + randomUUID() + '@koupreng.test', password: 'V9!Kp-' + randomUUID() };
    try {
      const registered = await fresh.request.post(userOrigin + '/api/v1/auth/register', {
        data: { fullName: 'V9 Local QA', ...account },
      });
      assert.ok(registered.ok(), 'Local account registration HTTP ' + registered.status());
      await signIn(fresh, userOrigin, 'USER', account);
      await route(fresh, userOrigin, '/app/events/new', '.event-create h1');
      await fresh.getByRole('button', { name: 'Birthday', exact: true }).click();
      const next = fresh.getByRole('button', { name: 'Next', exact: true });
      await next.click();
      await fresh.locator('[name="title"]').fill('V9 birthday QA ' + Date.now());
      await fresh.locator('[name="hostName"]').fill('Local QA host');
      await next.click();
      await fresh.locator('[name="eventDate"]').fill(new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10));
      await fresh.locator('[name="eventTime"]').fill('17:30');
      await fresh.locator('[name="venueName"]').fill('QA venue');
      await fresh.locator('[name="venueAddress"]').fill('Phnom Penh');
      await next.click();
      await fresh.getByRole('button', { name: /^(Select|Selected) .*Event Essential$/ }).click();
      await next.click();
      const creating = fresh.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/invitations' && response.request().method() === 'POST');
      const [created] = await Promise.all([creating, fresh.getByRole('button', { name: 'Create event', exact: true }).click()]);
      if (!created.ok()) {
        const problem = await created.json();
        throw new Error('Event creation HTTP ' + created.status() + ' (' + (problem.code || problem.errorCode || 'no error code') + ')');
      }
      await fresh.waitForURL(/\/app\/events\/\d+\/invitation/);
      const saveDetails = fresh.getByRole('button', { name: 'Save details', exact: true });
      await saveDetails.waitFor();
      await fresh.locator('[name="venueName"]').fill('Updated QA venue');
      await saveDetails.click();
      await fresh.getByText('Saved to event', { exact: true }).waitFor();
      await fresh.reload();
      assert.equal(await fresh.locator('[name="venueName"]').inputValue(), 'Updated QA venue');
    } finally {
      await fresh.context().close();
    }
  });
  await record('Admin signs in against local MySQL and opens action center', async () => {
    adminToken = await signIn(admin, adminOrigin, 'ADMIN');
    await admin.getByRole('heading', { name: 'Action Center' }).waitFor();
  });
  if (adminToken) {
    for (const [path, selector] of [
      ['/users', '.customer-row-identity'], ['/invitations', 'h1'], ['/payments', '.payment-order-queue'],
      ['/packages', 'h1'], ['/reports', 'h1'], ['/system-logs', 'h1'], ['/notifications', 'h1'],
    ]) {
      await record('Admin opens ' + path, () => route(admin, adminOrigin, path, selector));
    }
    await record('Admin inspects seeded account and opens preferences', async () => {
      await route(admin, adminOrigin, '/users/1', '.customer-360-profile');
      await admin.getByRole('button', { name: 'Display preferences' }).click();
      await admin.getByRole('dialog', { name: 'Display and accessibility' }).getByLabel('Text size').selectOption('large');
      assert.equal(await admin.locator('.admin-shell').getAttribute('data-admin-text'), 'large');
    });
  }
} finally {
  await browser.close();
  await writeFile(new URL(mode === 'baseline-preview' ? './baseline-local-workflows.json' : './local-workflows.json', import.meta.url), JSON.stringify(results, null, 2) + '\n');
}
if (results.some(item => item.status !== 'PASS')) process.exitCode = 1;
