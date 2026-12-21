/* Synced from scripts/pwa/swPolicy.mjs. Run node scripts/sync-pwa-assets.cjs to update. */
/**
 * Shared Koupreng V8 Service Worker cache-isolation and privacy policy.
 * Imported by Vitest unit suites and inlined into generated build-time SW bundles.
 */

export const SENSITIVE_PATH_PREFIXES = [
  '/api/v1/auth',
  '/api/auth',
  '/api/v1/admin',
  '/api/v1/payments',
  '/api/payments',
  '/api/v1/orders',
  '/api/v1/subscriptions',
  '/api/v1/checkout',
  '/api/v1/guests',
  '/api/v1/rsvp',
  '/api/v1/seating',
  '/api/v1/tickets',
  '/api/v1/ticket',
  '/api/v1/qr',
  '/api/v1/check-in',
  '/api/v1/memories',
  '/api/v1/wishes',
  '/api/v1/expenses',
  '/api/v1/gifts',
  '/api/v1/budget',
  '/api/v1/events',
  '/api/v1/dashboard',
  '/api/v1/invitations',
  '/api/v1/notifications',
  '/api/v1/users',
  '/api/v1/organizations',
  '/api/v1/ai',
  '/uploads-private/',
  '/api/',
  '/uploads/',
  '/i/',
  '/w/',
  '/welcome/',
  '/photographer/',
  '/preview/',
  '/event/',
  '/payments/',
  '/reset-password',
  '/telegram/',
  '/templates/creative-canvas/preview',
];

export const SENSITIVE_PATH_TOKENS = [
  'token',
  'ticket',
  'qr',
  'checkin',
  'check-in',
  'seat-lookup',
  'memories/pending',
  'dev-monitor/stream',
];

// API endpoints stay network-only in the SW so auth/privacy guarantees,
// live pricing/template publishing, and browser-layer mocks stay consistent.
// Public template assets (/templates/*, /images/*) remain SW-cached via public-swr.
export const PUBLIC_CACHEABLE_API_PREFIXES = [];

export function buildCacheNames(appId, buildId) {
  const safeApp = appId === 'admin' ? 'koupreng-admin' : 'koupreng-user';
  const safeBuild = String(buildId || 'v8').replace(/[^a-zA-Z0-9._-]/g, '-');
  return {
    appPrefix: `${safeApp}-`,
    staticCache: `${safeApp}-static-v8-${safeBuild}`,
    publicCache: `${safeApp}-public-v8-${safeBuild}`,
  };
}

export function isSensitivePath(pathname) {
  const lower = String(pathname || '/').toLowerCase();
  if (SENSITIVE_PATH_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`) || lower.startsWith(prefix))) {
    return true;
  }
  return SENSITIVE_PATH_TOKENS.some((token) => lower.includes(token));
}

export function isCacheablePublicApi(pathname, hasAuthHeader = false) {
  if (hasAuthHeader) return false;
  const lower = String(pathname || '/').toLowerCase();
  if (isSensitivePath(lower)) return false;
  return PUBLIC_CACHEABLE_API_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`));
}

export function shouldCacheHttpResponse(response, requestUrl = '') {
  if (!response || !response.ok) return false;
  if (response.type === 'opaque' || response.redirected || response.status === 206) return false;
  const cc = (response.headers?.get?.('cache-control') || '').toLowerCase();
  if (cc.includes('no-store') || cc.includes('private')) return false;
  if (response.headers?.has?.('set-cookie') || /(?:^|,)\s*(?:cookie|authorization|\*)\s*(?:,|$)/i.test(response.headers?.get?.('vary') || '')) return false;
  const ct = (response.headers?.get?.('content-type') || '').toLowerCase();
  if (String(requestUrl).includes('/api/') && ct.includes('text/html')) return false;
  return true;
}

export function classifyRequestStrategy({ method, url, origin, mode, hasAuthHeader, acceptHeader, appId = 'user', hasRange = false }) {
  if (String(method || 'GET').toUpperCase() !== 'GET') return 'network-only';
  const parsed = new URL(url, origin);
  if (parsed.origin !== origin) return 'network-only';
  // The Admin launcher lands here after the signed-out dashboard redirect.
  // It receives the generic offline shell, never a response cached by query.
  const adminLauncherSignIn = appId === 'admin' && mode === 'navigate'
    && parsed.pathname === '/login' && parsed.search === '?next=%2Fdashboard';
  if (parsed.search && !adminLauncherSignIn) return 'network-only';
  if (hasAuthHeader || hasRange) return 'network-only';
  if ((acceptHeader || '').includes('text/event-stream')) return 'network-only';

  const pathname = parsed.pathname;
  if (mode !== 'navigate' && pathname.startsWith('/assets/')) {
    // Vite may preserve spaces and Khmer filenames in fingerprinted chunks.
    try {
      const name = decodeURIComponent(pathname.slice('/assets/'.length));
      if (/^[\p{L}\p{M}\p{N}_. ()-]+-[\w-]{8,}\.[\w]+$/u.test(name)) return 'immutable-static';
    } catch { return 'network-only'; }
  }
  if (pathname.includes('%')) return 'network-only';
  if (pathname.endsWith('/sw.js') || pathname.endsWith('/admin-sw.js')) return 'network-only';
  if (isSensitivePath(pathname)) return 'network-only';

  if (mode === 'navigate') {
    const shell = appId === 'admin'
      ? /^\/(?:dashboard|login)?\/?$/.test(pathname)
      : /^\/(?:app(?:\/[a-z0-9-]+)*|templates|pricing|contact|login|register)?\/?$/i.test(pathname);
    return shell ? 'navigate-shell' : 'network-only';
  }

  if (pathname.startsWith('/fonts/') || pathname.startsWith('/branding/')) return 'static-asset';
  if (pathname === '/manifest.webmanifest') return 'manifest-revalidate';
  if (appId === 'admin') return 'network-only';
  if (pathname.startsWith('/templates/') || pathname.startsWith('/images/') || pathname.startsWith('/music/')) {
    return 'public-swr';
  }
  if (isCacheablePublicApi(pathname, hasAuthHeader)) return 'public-api-network-first';
  if (pathname.startsWith('/api/') || pathname.startsWith('/uploads/')) return 'network-only';

  return 'network-only';
}

export function isForeignOrActiveCache(cacheName, { appPrefix, staticCache, publicCache }) {
  // Never delete another app's cache namespace! Only clean old caches belonging to this app.
  if (!cacheName.startsWith(appPrefix)) return false;
  return cacheName !== staticCache && cacheName !== publicCache;
}
