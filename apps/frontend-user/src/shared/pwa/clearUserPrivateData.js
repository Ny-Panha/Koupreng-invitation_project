/**
 * Clears account-scoped local state, IndexedDB draft media/galleries, session recovery
 * snapshots, and non-static runtime SW caches on logout or account switch so shared
 * devices never expose a previous account's drafts or cached responses.
 */

import { clearPushDevice } from './pushBinding.mjs';

const USER_PUBLIC_CACHE_PREFIX = 'koupreng-user-public-';

function clearIndexedDbStore(dbName, storeName) {
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: storeName === 'files' ? 'key' : 'draftId' });
        }
      };
      request.onsuccess = () => {
        try {
          const db = request.result;
          if (!db.objectStoreNames.contains(storeName)) {
            db.close();
            resolve();
            return;
          }
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).clear();
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); resolve(); };
        } catch {
          resolve();
        }
      };
      request.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function clearStorageByPrefix(storage, prefixes) {
  if (!storage) return;
  try {
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
        keys.push(key);
      }
    }
    keys.forEach((key) => storage.removeItem(key));
  } catch {
    // Ignore storage access errors in private contexts.
  }
}

export async function clearUserPrivateLocalData() {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem('koupreng.host.activeEventId');
  } catch {
    // Ignore storage access errors.
  }

  clearStorageByPrefix(window.sessionStorage, [
    'koupreng.template_intent',
    'koupreng.event.lastModule.',
    'studio_recovery',
    'koupreng.studio',
    'koupreng.draft',
  ]);
  clearStorageByPrefix(window.localStorage, [
    'koupreng.draft',
    'koupreng.studio.draft',
  ]);

  await Promise.all([
    clearPushDevice('user'),
    clearIndexedDbStore('koupreng_draft_media', 'files'),
    clearIndexedDbStore('koupreng_gallery', 'items'),
  ]);

  // An older active worker can delete the waiting release's static cache.
  // Remove the current app's public caches directly during the rollout.
  if (typeof caches !== 'undefined') {
    try {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(USER_PUBLIC_CACHE_PREFIX))
          .map((name) => caches.delete(name))
      );
    } catch {
      // Ignore cache cleanup errors when unsupported.
    }
  }
}
