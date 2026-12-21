import { beforeEach, describe, expect, test, vi } from 'vitest';
import { clearUserPrivateLocalData } from './clearUserPrivateData';

describe('clearUserPrivateLocalData', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  test('clears studio drafts, host event pointer, and public caches while keeping UI language/theme', async () => {
    localStorage.setItem('koupreng.lang', 'km');
    localStorage.setItem('koupreng.colorMode', 'dark');
    localStorage.setItem('koupreng.host.activeEventId', '101');
    localStorage.setItem('koupreng.draft.101', '{"title":"secret"}');
    sessionStorage.setItem('studio_recovery_101', '{"draft":true}');
    sessionStorage.setItem('koupreng.template_intent', 'khmer-celestial');
    sessionStorage.setItem('koupreng.event.lastModule.7.101', 'guests');

    const deleted = [];
    const postMessage = vi.fn();
    Object.defineProperty(globalThis, 'caches', {
      configurable: true,
      value: {
        keys: async () => ['koupreng-user-static-v8-abc', 'koupreng-user-static-v83-waiting', 'koupreng-user-public-v8-abc', 'koupreng-admin-public-v8-xyz'],
        delete: async (name) => { deleted.push(name); return true; },
      },
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: { postMessage } },
    });

    await clearUserPrivateLocalData();

    expect(localStorage.getItem('koupreng.lang')).toBe('km');
    expect(localStorage.getItem('koupreng.colorMode')).toBe('dark');
    expect(localStorage.getItem('koupreng.host.activeEventId')).toBeNull();
    expect(localStorage.getItem('koupreng.draft.101')).toBeNull();
    expect(sessionStorage.getItem('studio_recovery_101')).toBeNull();
    expect(sessionStorage.getItem('koupreng.template_intent')).toBeNull();
    expect(sessionStorage.getItem('koupreng.event.lastModule.7.101')).toBeNull();
    expect(postMessage).not.toHaveBeenCalled();
    expect(deleted).toEqual(['koupreng-user-public-v8-abc']);
  });
});
