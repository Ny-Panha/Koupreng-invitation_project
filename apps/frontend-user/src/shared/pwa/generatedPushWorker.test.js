// @vitest-environment node
import { runInNewContext } from 'node:vm';
import { expect, test, vi } from 'vitest';
import { renderServiceWorkerSource } from './viteServiceWorkerPlugin.mjs';

const device = '11111111-2222-4333-8444-555555555555';

function worker(appId) {
  const handlers = new Map();
  const origin = 'https://pwa.example.test';
  const binding = { id: device, active: true };
  const focus = vi.fn();
  const postMessage = vi.fn();
  const target = appId === 'admin' ? '/notifications' : '/app/notifications';
  const self = {
    addEventListener: (name, handler) => handlers.set(name, handler),
    location: { origin },
    registration: { showNotification: vi.fn() },
    clients: { matchAll: async () => [{ url: origin + target, focus, postMessage }], openWindow: vi.fn() },
  };
  const indexedDB = {
    open() {
      const tx = { objectStore: () => ({ get: () => ({ result: binding }) }) };
      const request = { result: { transaction: () => tx, close: () => {} } };
      queueMicrotask(() => { request.onsuccess(); tx.oncomplete(); });
      return request;
    },
  };
  runInNewContext(renderServiceWorkerSource({ appId, buildId: 'fixture', precacheUrls: [] }), { self, indexedDB, URL });
  const invoke = (name, event) => {
    let completion;
    handlers.get(name)({ ...event, waitUntil: (promise) => { completion = promise; } });
    return completion;
  };
  return { self, focus, binding, invoke };
}

test.each(['user', 'admin'])('the generated %s worker rejects stale bindings and uses its own safe notification route', async (audience) => {
  const { self, focus, binding, invoke } = worker(audience);
  const payload = { v: 1, audience, device, language: 'en', tag: '932', url: 'https://outside.example/unsafe', title: 'Private fixture' };
  const dispatch = (data) => invoke('push', { data: { text: () => JSON.stringify(data), json: () => data } });
  await dispatch({ ...payload, audience: audience === 'user' ? 'admin' : 'user' });
  await dispatch({ ...payload, device: '33333333-2222-4333-8444-555555555555' });
  binding.active = false;
  await dispatch(payload);
  expect(self.registration.showNotification).not.toHaveBeenCalled();
  binding.active = true;
  await dispatch(payload);
  expect(self.registration.showNotification).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Koupreng'),
    expect.objectContaining({ body: 'You have a new notification.', data: { device } }));
  const notice = { close: vi.fn(), data: { device, url: payload.url } };
  await invoke('notificationclick', { notification: notice });
  expect(notice.close).toHaveBeenCalledOnce();
  expect(focus).toHaveBeenCalledOnce();
  expect(self.clients.openWindow).not.toHaveBeenCalled();
});
