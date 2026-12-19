// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  buildCacheNames,
  classifyRequestStrategy,
  isForeignOrActiveCache,
  isSensitivePath,
  shouldCacheHttpResponse,
} from './swPolicy.mjs';

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url));

describe('Koupreng V8 PWA architecture & cache privacy policy', () => {
  test('synced PWA helper modules match scripts/pwa canonical sources', () => {
    for (const file of ['swPolicy.mjs', 'viteServiceWorkerPlugin.mjs', 'pwaRuntime.js', 'pushBinding.mjs', 'PushPreferences.jsx', 'PushPreferences.css']) {
      const canonical = readFileSync(path.join(ROOT, 'scripts/pwa', file), 'utf8').replace(/\r\n/g, '\n');
      for (const dir of ['apps/frontend-user/src/shared/pwa', 'apps/frontend-admin/src/shared/pwa']) {
        const synced = readFileSync(path.join(ROOT, dir, file), 'utf8').replace(/\r\n/g, '\n');
        const body = synced.slice(synced.indexOf('\n') + 1);
        expect(body, `${dir}/${file} drifted; run node scripts/sync-pwa-assets.cjs`).toBe(canonical);
      }
    }
  });

  test('User and Admin ship distinct valid manifests and physically present maskable icons', () => {
    const userManifest = JSON.parse(readFileSync(path.join(ROOT, 'apps/frontend-user/public/manifest.webmanifest'), 'utf8'));
    const adminManifest = JSON.parse(readFileSync(path.join(ROOT, 'apps/frontend-admin/public/manifest.webmanifest'), 'utf8'));

    expect(userManifest.name).not.toBe(adminManifest.name);
    expect(userManifest.short_name).not.toBe(adminManifest.short_name);
    expect(userManifest.theme_color).not.toBe(adminManifest.theme_color);
    expect(userManifest.id).toBe('/');
    expect(adminManifest.id).toBe('/dashboard');
    expect(userManifest.start_url).toBe('/');
    expect(adminManifest.start_url).toBe('/dashboard');
    expect(userManifest.display).toBe('standalone');
    expect(adminManifest.display).toBe('standalone');

    for (const [appDir, manifest] of [
      ['apps/frontend-user/public', userManifest],
      ['apps/frontend-admin/public', adminManifest],
    ]) {
      const has192Any = manifest.icons.some((i) => i.sizes === '192x192' && i.purpose.includes('any'));
      const has512Any = manifest.icons.some((i) => i.sizes === '512x512' && i.purpose.includes('any'));
      const has192Mask = manifest.icons.some((i) => i.sizes === '192x192' && i.purpose.includes('maskable'));
      const has512Mask = manifest.icons.some((i) => i.sizes === '512x512' && i.purpose.includes('maskable'));
      expect(has192Any && has512Any && has192Mask && has512Mask, `${appDir} missing required icons`).toBe(true);

      for (const icon of manifest.icons) {
        const iconPath = path.join(ROOT, appDir, icon.src.replace(/^\//, ''));
        expect(existsSync(iconPath), `Missing manifest icon file: ${iconPath}`).toBe(true);
      }
    }
  });

  test('never caches auth, payments, private guests, tickets, QR tokens, or Admin APIs', () => {
    const origin = 'https://koupreng.example';
    const sensitiveUrls = [
      `${origin}/api/v1/auth/me`,
      `${origin}/api/v1/payments/checkout`,
      `${origin}/api/v1/orders/123`,
      `${origin}/api/v1/admin/users`,
      `${origin}/api/v1/invitations/10/guests`,
      `${origin}/api/v1/invitations/10/ticket?token=secret`,
      `${origin}/api/v1/public/invitations/abc?token=guest-proof`,
      `${origin}/api/v1/invitations/10/check-in/scan`,
      `${origin}/api/v1/invitations/10/memories/pending`,
      `${origin}/uploads-private/passport.jpg`,
      `${origin}/templates/creative-canvas/preview?embed=true`,
    ];

    for (const url of sensitiveUrls) {
      expect(
        classifyRequestStrategy({ method: 'GET', url, origin, mode: 'cors', hasAuthHeader: false, acceptHeader: 'application/json', appId: 'user' }),
        `User SW must never cache ${url}`
      ).toBe('network-only');
    }

    // Authenticated requests are always network-only, even on otherwise public endpoints.
    expect(
      classifyRequestStrategy({
        method: 'GET',
        url: `${origin}/api/v1/templates`,
        origin,
        mode: 'cors',
        hasAuthHeader: true,
        acceptHeader: 'application/json',
        appId: 'user',
      })
    ).toBe('network-only');

    // Admin SW treats ALL /api/* as network-only.
    expect(
      classifyRequestStrategy({
        method: 'GET',
        url: `${origin}/api/v1/templates`,
        origin,
        mode: 'cors',
        hasAuthHeader: false,
        acceptHeader: 'application/json',
        appId: 'admin',
      })
    ).toBe('network-only');

    // Non-GET mutations are always network-only.
    expect(
      classifyRequestStrategy({
        method: 'POST',
        url: `${origin}/api/v1/rsvp`,
        origin,
        mode: 'cors',
        hasAuthHeader: false,
        acceptHeader: 'application/json',
        appId: 'user',
      })
    ).toBe('network-only');

    expect(isSensitivePath('/api/v1/seat-lookup')).toBe(true);
  });

  test('respects Cache-Control privacy directives and isolates User vs Admin cache cleanup', () => {
    expect(shouldCacheHttpResponse({ ok: true, type: 'basic', headers: new Headers({ 'Cache-Control': 'no-store' }) })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, type: 'basic', headers: new Headers({ 'Cache-Control': 'private, max-age=60' }) })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, type: 'basic', headers: new Headers({ 'Set-Cookie': 'sid=1' }) })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, type: 'opaque', headers: new Headers() })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, redirected: true, headers: new Headers() })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, status: 206, headers: new Headers() })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, headers: new Headers({ Vary: 'Accept-Encoding, Cookie' }) })).toBe(false);
    expect(shouldCacheHttpResponse({ ok: true, type: 'basic', headers: new Headers({ 'Cache-Control': 'public, max-age=3600' }) })).toBe(true);

    const userNames = buildCacheNames('user', 'build2');
    const adminNames = buildCacheNames('admin', 'build2');
    expect(userNames.staticCache).not.toBe(adminNames.staticCache);
    expect(userNames.publicCache).not.toBe(adminNames.publicCache);

    // User cleanup deletes older user cache but MUST ignore admin caches.
    expect(isForeignOrActiveCache('koupreng-user-static-v8-build1', userNames)).toBe(true);
    expect(isForeignOrActiveCache(userNames.staticCache, userNames)).toBe(false);
    expect(isForeignOrActiveCache(adminNames.staticCache, userNames)).toBe(false);
    expect(isForeignOrActiveCache(adminNames.publicCache, userNames)).toBe(false);
    expect(isForeignOrActiveCache(userNames.staticCache, adminNames)).toBe(false);
  });

  test('permits the workspace shell and rejects token paths, alternate query keys and range requests', () => {
    const origin = 'https://koupreng.example';
    const strategy = (path, mode = 'navigate', hasRange = false) => classifyRequestStrategy({
      url: origin + path, origin, mode, hasRange,
    });
    expect(strategy('/app/events/101/invitation')).toBe('navigate-shell');
    expect(strategy('/welcome/private-fixture')).toBe('network-only');
    expect(strategy('/photographer/private-fixture')).toBe('network-only');
    expect(strategy('/i/private-fixture')).toBe('network-only');
    expect(strategy('/images/photo.webp?X-Amz-Signature=fixture', 'cors')).toBe('network-only');
    expect(strategy('/assets/video-ABCDEFGH.mp4', 'cors', true)).toBe('network-only');
    expect(strategy('/assets/editor-ABCDEFGH.js', 'cors')).toBe('immutable-static');
    expect(strategy('/assets/ចម្រៀង%20ខ្មែរ-ABCDEFGH.js', 'cors')).toBe('immutable-static');
    expect(strategy('/assets/%2fprivate-ABCDEFGH.js', 'cors')).toBe('network-only');
  });

  test('lets the signed-out Admin launcher reload the static shell without allowing other login queries', () => {
    const origin = 'https://admin.koupreng.example';
    const strategy = (query, overrides) => classifyRequestStrategy({
      url: `${origin}/login${query}`, origin, mode: 'navigate', appId: 'admin', ...overrides,
    });
    expect(strategy('?next=%2Fdashboard')).toBe('navigate-shell');
    expect(strategy('?next=%2Fdashboard', { appId: 'user' })).toBe('network-only');
    expect(strategy('?next=%2Fdashboard', { hasAuthHeader: true })).toBe('network-only');
    expect(strategy('?next=%2Fdashboard&token=fixture')).toBe('network-only');
    expect(strategy('?next=%2Fpayments')).toBe('network-only');
  });
});
