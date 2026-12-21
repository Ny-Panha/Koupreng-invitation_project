/* Synced from scripts/pwa/pushBinding.mjs. Run node scripts/sync-pwa-assets.cjs to update. */
export function pushBinding(audience, value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('koupreng-' + audience + '-push-device', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onblocked = () => reject(new Error('Push storage is blocked'));
    request.onerror = () => reject(new Error('Push storage is unavailable'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('state', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('state');
      const operation = value === undefined ? store.get('device')
        : value === null ? store.delete('device') : store.put(value, 'device');
      tx.oncomplete = () => { db.close(); resolve(operation.result); };
      tx.onabort = () => { db.close(); reject(new Error('Push storage was interrupted')); };
    };
  });
}

export async function appPushRegistration(audience) {
  const registration = await globalThis.navigator?.serviceWorker?.getRegistration('/');
  const path = audience === 'admin' ? '/admin-sw.js' : '/sw.js';
  return registration?.active?.scriptURL === new URL(path, window.location.origin).href ? registration : null;
}

export async function clearPushDevice(audience, revoke) {
  try {
    await globalThis.navigator?.clearAppBadge?.();
  } catch { /* Badging is optional. */ }
  if (!globalThis.navigator?.serviceWorker || !globalThis.indexedDB) return true;
  try {
    const previous = await pushBinding(audience);
    if (previous?.id) await pushBinding(audience, { id: previous.id, active: false });
    const registration = await appPushRegistration(audience);
    const notifications = await registration?.getNotifications();
    notifications?.forEach((notice) => notice.close());
    const subscription = await registration?.pushManager?.getSubscription();
    await subscription?.unsubscribe();
    if (await registration?.pushManager?.getSubscription()) return false;
    if (previous?.id && revoke) {
      await revoke(previous.id);
      await pushBinding(audience, null);
    }
    return true;
  } catch {
    // Keep the local binding disabled. Reconnect retries cleanup before enrollment.
    return false;
  }
}

export async function setUnreadBadge(count) {
  if (!Number.isSafeInteger(count) || count < 0) return;
  try {
    if (count === 0) await navigator.clearAppBadge?.();
    else await navigator.setAppBadge?.(count);
  } catch { /* Some browsers expose badging only for installed apps. */ }
}
