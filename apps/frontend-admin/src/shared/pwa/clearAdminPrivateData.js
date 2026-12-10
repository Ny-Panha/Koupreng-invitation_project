/**
 * Clears Admin account-scoped route history, temporary session buffers, and any
 * non-static service-worker caches on Admin logout or account switch.
 */

const ADMIN_PUBLIC_CACHE_PREFIX = 'koupreng-admin-public-';

export async function clearAdminPrivateLocalData() {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem('koupreng.admin.recentRoutes');
    localStorage.removeItem('koupreng_admin_recent_routes');
    sessionStorage.clear();
  } catch {
    // Ignore restricted storage contexts.
  }

  if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
    try {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_PRIVATE_CACHES' });
    } catch {
      // Fallback below.
    }
  }

  if (typeof caches !== 'undefined') {
    try {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(ADMIN_PUBLIC_CACHE_PREFIX))
          .map((name) => caches.delete(name))
      );
    } catch {
      // Ignore Cache API errors when unsupported.
    }
  }
}
