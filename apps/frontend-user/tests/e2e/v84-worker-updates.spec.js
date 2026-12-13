import { expect } from '@playwright/test';
import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kouprengPwaPlugin } from '../../src/shared/pwa/viteServiceWorkerPlugin.mjs';
import { fixtures } from './support/studioFixtures.js';
import { test } from './support/pwaHttpFixture.js';

test.use({ serviceWorkers: 'allow' });

const distribution = fileURLToPath(new URL('../../dist/', import.meta.url));
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

test('a waiting worker reloads only the consenting tab and retains the previous private-free bundle cache', async ({ context }) => {
  test.setTimeout(60_000);
  const staged = await fs.mkdtemp(path.join(os.tmpdir(), 'koupreng-pwa-release-'));
  const originalIndex = await fs.readFile(path.join(distribution, 'index.html'), 'utf8');
  const originalWorker = await fs.readFile(path.join(distribution, 'sw.js'), 'utf8');
  const precache = JSON.parse(originalWorker.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/)[1]);
  const previousChunk = precache.find((url) => /\/assets\/index-.*\.js$/.test(url));
  for (const url of precache) {
    const relative = decodeURIComponent(url.slice(1));
    const target = path.join(staged, relative);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(path.join(distribution, relative), target);
  }
  await fs.writeFile(path.join(staged, 'index.html'), originalIndex.replace('</head>', '<meta name="release-test" content="next"></head>'));
  const next = kouprengPwaPlugin({ appId: 'user' });
  next.configResolved({ build: { outDir: staged }, root: staged });
  next.closeBundle();
  const nextWorker = await fs.readFile(path.join(staged, 'sw.js'), 'utf8');
  expect(nextWorker).not.toEqual(originalWorker);
  let version = 1;
  const requests = { redirect: 0, redirectTarget: 0, publicAsset: [], updateShell: [] };
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/sw.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
      response.end(version === 1 ? originalWorker : nextWorker);
      return;
    }
    if (pathname === '/images/redirect-fixture.png') {
      requests.redirect += 1;
      response.writeHead(302, { Location: '/api/redirect-target' }).end();
      return;
    }
    if (pathname === '/api/session-fixture') {
      response.writeHead(204, {
        'Cache-Control': 'no-store',
        'Set-Cookie': 'privacy_fixture=1; HttpOnly; SameSite=Strict; Path=/',
      }).end();
      return;
    }
    if (pathname.startsWith('/api/')) {
      if (pathname === '/api/redirect-target') requests.redirectTarget += 1;
      const cookie = /(?:^|;\s*)privacy_fixture=1(?:;|$)/.test(request.headers.cookie || '');
      response.writeHead(cookie ? 200 : 401, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify({ data: null, cookie }));
      return;
    }
    if (pathname === '/images/public-fixture.png') {
      requests.publicAsset.push(Boolean(request.headers.cookie));
      response.writeHead(200, { 'Content-Type': 'image/png' }).end('fixture bytes');
      return;
    }
    if (pathname === '/images/archive-fixture.png') {
      response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, no-store', Vary: 'Cookie' });
      response.end('private response at a public-looking URL');
      return;
    }
    if (version === 2 && pathname === '/index.html') requests.updateShell.push(Boolean(request.headers.cookie));
    const publicFile = pathname === '/' || !path.extname(pathname) ? 'index.html' : decodeURIComponent(pathname.slice(1));
    const directory = version === 2 && publicFile === 'index.html' ? staged : distribution;
    try {
      const data = await fs.readFile(path.join(directory, publicFile));
      const headers = { 'Content-Type': types[path.extname(publicFile)] || 'application/octet-stream' };
      if (publicFile === 'index.html') headers['Cache-Control'] = 'no-cache, must-revalidate';
      response.writeHead(200, headers);
      response.end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const first = await context.newPage();
    const second = await context.newPage();
    await first.goto(origin + '/login');
    await first.waitForFunction(() => navigator.serviceWorker.controller);
    await second.goto(origin + '/login');
    await second.waitForFunction(() => navigator.serviceWorker.controller);
    await second.evaluate(async () => {
      window.unsavedFixture = 'Do not reload this tab';
      await fetch('/api/session-fixture', { method: 'POST' });
    });
    const probes = await second.evaluate(async () => {
      const privateResponse = await fetch('/api/private');
      await fetch('/images/public-fixture.png');
      const privateAssetStatus = (await fetch('/images/archive-fixture.png')).status;
      await fetch('/images/redirect-fixture.png').catch(() => {});
      const names = await caches.keys();
      const keys = await Promise.all(names.map(async (name) => (await (await caches.open(name)).keys()).map((key) => key.url)));
      return { privateStatus: privateResponse.status, cookie: (await privateResponse.json()).cookie, privateAssetStatus, names, keys: keys.flat() };
    });
    expect(probes).toMatchObject({ privateStatus: 200, cookie: true });
    expect.soft(requests.publicAsset, 'Static worker requests must omit session credentials').toEqual([false]);
    expect(probes.privateAssetStatus).toBe(200);
    expect(requests.redirect).toBeGreaterThan(0);
    expect(requests.redirectTarget).toBe(0);
    expect(probes.keys.some((url) => /\/api\/|redirect-fixture|archive-fixture/.test(url))).toBe(false);
    expect(probes.keys).toContain(origin + '/images/public-fixture.png');
    const previousCache = probes.names.find(name => name.startsWith('koupreng-user-static-v83-'));
    expect(previousCache).toBeTruthy();

    version = 2;
    await first.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    const reload = first.locator('.kp-pwa-pill--update .kp-pwa-btn--primary');
    await expect(reload).toBeVisible();
    expect.soft(requests.updateShell, 'Waiting worker precache must omit session credentials').toEqual([false]);
    await first.evaluate(() => window.addEventListener('koupreng:pwa-reload', (event) => event.preventDefault(), { once: true }));
    await reload.click();
    expect(await first.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting))).toBe(true);
    expect(await second.evaluate(async ({ url, cacheName }) => Boolean(await caches.match(url, { cacheName })), {
      url: previousChunk, cacheName: previousCache,
    })).toBe(true);
    await Promise.all([
      first.waitForEvent('framenavigated', (frame) => frame === first.mainFrame()),
      reload.click(),
    ]);
    await expect(first.locator('meta[name="release-test"]')).toHaveAttribute('content', 'next');
    expect(new URL(first.url()).pathname).toBe('/login');
    expect(await second.evaluate(() => window.unsavedFixture)).toBe('Do not reload this tab');
    await expect(second.locator('.kp-pwa-pill--update')).toBeVisible();
    const retained = await second.evaluate(async ({ url, cacheName }) => {
      const names = (await caches.keys()).filter((name) => name.startsWith('koupreng-user-static-v83-'));
      return { names, hasAsset: Boolean(await caches.match(url, { cacheName })) };
    }, { url: previousChunk, cacheName: previousCache });
    expect(retained.names).toHaveLength(2);
    expect(retained.hasAsset).toBe(true);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    // The fixture owns this freshly allocated temporary directory.
    await fs.rm(staged, { recursive: true });
  }
});

test('offline sign out removes User drafts in both tabs and keeps unrelated caches', async ({ page, context, userPwa }) => {
  const second = await context.newPage();
  await fixtures(userPwa.fixturePage(page));
  for (const tab of [page, second]) {
    await tab.setViewportSize({ width: 1440, height: 900 });
    if (tab === second) await fixtures(userPwa.fixturePage(tab));
    await tab.goto(`${userPwa.origin}/app/events/101`);
    await expect(tab.locator('.event-overview').first()).toBeVisible({ timeout: 15_000 });
    await tab.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await tab.evaluate(() => sessionStorage.setItem('koupreng.studio-recovery.7.101', 'private fixture'));
  }
  const storageSource = await fs.readFile(new URL('../../src/shared/storage/draftMediaStorage.js', import.meta.url), 'utf8');
  userPwa.serveStatic('/__fixture__/draftMediaStorage.js', 'text/javascript', storageSource);
  const draftMedia = await page.evaluate(async (moduleUrl) => {
    await caches.open('koupreng-user-public-logout-fixture');
    await caches.open('koupreng-admin-public-foreign-fixture');
    const { saveDraftMediaFile, loadDraftMediaFile } = await import(moduleUrl);
    const file = new File(['private fixture'], 'fixture.txt', { type: 'text/plain', lastModified: 12345 });
    await saveDraftMediaFile('fixture', 'cover', file);
    const record = await loadDraftMediaFile('fixture', 'cover');
    return { name: record.file.name, type: record.file.type, modified: record.file.lastModified, text: await record.file.text() };
  }, `${userPwa.origin}/__fixture__/draftMediaStorage.js`);
  expect(draftMedia).toEqual({ name: 'fixture.txt', type: 'text/plain', modified: 12345, text: 'private fixture' });
  await page.getByRole('button', { name: 'Audit Host' }).click();
  await context.setOffline(true);
  try {
    await page.locator('.host-profile-menu-item.logout').click();
    for (const tab of [page, second]) {
      await expect.poll(() => tab.evaluate(() => ({
        draft: sessionStorage.getItem('koupreng.studio-recovery.7.101'),
        auth: Boolean(sessionStorage.getItem('koupreng.auth')),
      }))).toEqual({ draft: null, auth: false });
    }
    await expect.poll(() => page.evaluate(async () => {
      const names = await caches.keys();
      const files = await new Promise((resolve, reject) => {
        const request = indexedDB.open('koupreng_draft_media', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('files', 'readonly');
          const count = tx.objectStore('files').count();
          tx.oncomplete = () => { db.close(); resolve(count.result); };
        };
      });
      return { files, removed: !names.includes('koupreng-user-public-logout-fixture'),
        retained: names.includes('koupreng-admin-public-foreign-fixture') };
    })).toEqual({ files: 0, removed: true, retained: true });
  } finally {
    await context.setOffline(false);
  }
});
